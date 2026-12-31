// The point-mass solver of src/ballistics/solver.ts in plain C++17. It needs nothing from the engine,
// so unreal/Tests/solver_test.cpp can hold it against the numbers of the TypeScript solver.
// Metres and seconds. X downrange, Y up, Z right. The line of sight is Y = 0.
#pragma once

#include <cmath>
#include <cstddef>

#include "ZeroBookDrag.h"

namespace ZeroBook
{
constexpr double Pi = 3.14159265358979323846;
constexpr double Gravity = 9.80665;
constexpr double DryGas = 287.058;
constexpr double VapourGas = 461.495;
constexpr double BcToSi = 703.06957964;

struct Vec { double X = 0, Y = 0, Z = 0; };

struct Air
{
	double TemperatureC = 15;
	/** At the range, not at sea level. */
	double PressureHpa = 1013.25;
	/** 0 to 1. */
	double Humidity = 0;
};

struct Shot
{
	double MuzzleVelocityMps = 940;
	double Bc = 0.243;
	bool bG7 = false;
	double SightHeightM = 0.0685;
	double ZeroRangeM = 100;
	double DialUpRad = 0;
	double DialRightRad = 0;
	Air Now;
	/** The air on the day the rifle was zeroed. */
	Air AtZero;
	/** Where the air goes. */
	Vec WindMps;
	/** Uphill is positive. */
	double SlopeRad = 0;
	/** Rifle leaned about the line of sight. To the right is positive. */
	double CantRad = 0;
};

struct Impact { double UpM = 0, RightM = 0, TimeS = 0, SpeedMps = 0; };

inline double AirDensity(const Air& A)
{
	const double Kelvin = A.TemperatureC + 273.15;
	const double Vapour = A.Humidity * 6.1078 * std::pow(10.0, 7.5 * A.TemperatureC / (A.TemperatureC + 237.3)) * 100;
	const double Dry = std::fmax(0.0, A.PressureHpa * 100 - Vapour);
	return Dry / (DryGas * Kelvin) + Vapour / (VapourGas * Kelvin);
}

inline double SpeedOfSound(const Air& A) { return std::sqrt(1.4 * DryGas * (A.TemperatureC + 273.15)); }

template <std::size_t N>
double DragFrom(const DragRow (&Table)[N], double Mach)
{
	if (Mach <= Table[0].Mach) return Table[0].Cd;
	if (Mach >= Table[N - 1].Mach) return Table[N - 1].Cd;
	std::size_t Lo = 0, Hi = N - 1;
	while (Hi - Lo > 1)
	{
		const std::size_t Mid = (Lo + Hi) / 2;
		(Table[Mid].Mach <= Mach ? Lo : Hi) = Mid;
	}
	const double T = (Mach - Table[Lo].Mach) / (Table[Hi].Mach - Table[Lo].Mach);
	return Table[Lo].Cd + (Table[Hi].Cd - Table[Lo].Cd) * T;
}

/** Flies the bullet to a range with the bore at these angles to the line of sight. */
inline Impact Fly(const Shot& S, const Air& A, const Vec& Wind, double SlopeRad, double CantRad, double BoreUpRad, double BoreRightRad, double RangeM)
{
	// The bore turns with the rifle, gravity does not.
	const double Cc = std::cos(CantRad), Sc = std::sin(CantRad);
	const double UpRad = BoreUpRad * Cc - BoreRightRad * Sc, RightRad = BoreRightRad * Cc + BoreUpRad * Sc;
	const double Rho = AirDensity(A), Sound = SpeedOfSound(A), Bc = S.Bc * BcToSi;
	const double Gx = -Gravity * std::sin(SlopeRad), Gy = -Gravity * std::cos(SlopeRad);
	constexpr double Dt = 0.0004;
	auto Pull = [&](const Vec& V) -> Vec {
		const Vec R{V.X - Wind.X, V.Y - Wind.Y, V.Z - Wind.Z};
		const double Speed = std::sqrt(R.X * R.X + R.Y * R.Y + R.Z * R.Z);
		if (Speed < 1e-6) return {Gx, Gy, 0};
		const double Cd = S.bG7 ? DragFrom(G7, Speed / Sound) : DragFrom(G1, Speed / Sound);
		// US BC uses sectional density m/d2, not m/A, so the factor is pi/8 rather than 1/2.
		const double Drag = Pi / 8 * Rho * Speed * Cd / Bc;
		return {-Drag * R.X + Gx, -Drag * R.Y + Gy, -Drag * R.Z};
	};
	auto Step = [](const Vec& V, const Vec& K, double H) -> Vec { return {V.X + K.X * H, V.Y + K.Y * H, V.Z + K.Z * H}; };
	auto Mean = [](double A1, double B, double C, double D) { return (A1 + 2 * B + 2 * C + D) / 6; };

	Vec P{0, -S.SightHeightM * Cc, -S.SightHeightM * Sc};
	Vec V{S.MuzzleVelocityMps * std::cos(UpRad) * std::cos(RightRad), S.MuzzleVelocityMps * std::sin(UpRad), S.MuzzleVelocityMps * std::cos(UpRad) * std::sin(RightRad)};
	double T = 0;
	while (T < 8 && V.X > 30)
	{
		const Vec K1 = Pull(V), V2 = Step(V, K1, Dt / 2);
		const Vec K2 = Pull(V2), V3 = Step(V, K2, Dt / 2);
		const Vec K3 = Pull(V3), V4 = Step(V, K3, Dt);
		const Vec K4 = Pull(V4);
		const Vec Q{P.X + Dt * Mean(V.X, V2.X, V3.X, V4.X), P.Y + Dt * Mean(V.Y, V2.Y, V3.Y, V4.Y), P.Z + Dt * Mean(V.Z, V2.Z, V3.Z, V4.Z)};
		const Vec W{V.X + Dt * Mean(K1.X, K2.X, K3.X, K4.X), V.Y + Dt * Mean(K1.Y, K2.Y, K3.Y, K4.Y), V.Z + Dt * Mean(K1.Z, K2.Z, K3.Z, K4.Z)};
		if (Q.X >= RangeM)
		{
			const double U = (RangeM - P.X) / (Q.X - P.X);
			const double Before = std::sqrt(V.X * V.X + V.Y * V.Y + V.Z * V.Z), After = std::sqrt(W.X * W.X + W.Y * W.Y + W.Z * W.Z);
			return {P.Y + (Q.Y - P.Y) * U, P.Z + (Q.Z - P.Z) * U, T + Dt * U, Before + (After - Before) * U};
		}
		P = Q;
		V = W;
		T += Dt;
	}
	return {P.Y, P.Z, T, std::sqrt(V.X * V.X + V.Y * V.Y + V.Z * V.Z)};
}

/** Bore angle that brings the bullet back to the line of sight at the zero range. Work it out once per rifle and load. */
inline double ZeroAngle(const Shot& S)
{
	double Lo = -0.01, Hi = 0.05;
	for (int I = 0; I < 28; ++I)
	{
		const double Mid = (Lo + Hi) / 2;
		(Fly(S, S.AtZero, {}, 0, 0, Mid, 0, S.ZeroRangeM).UpM > 0 ? Hi : Lo) = Mid;
	}
	return (Lo + Hi) / 2;
}

/** Where a zeroed rifle hits, against the line of sight. */
inline Impact ImpactAt(const Shot& S, double RangeM)
{
	return Fly(S, S.Now, S.WindMps, S.SlopeRad, S.CantRad, ZeroAngle(S) + S.DialUpRad, S.DialRightRad, RangeM);
}
} // namespace ZeroBook
