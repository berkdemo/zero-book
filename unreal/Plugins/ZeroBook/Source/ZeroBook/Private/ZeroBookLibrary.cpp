#include "ZeroBookLibrary.h"

#include "ZeroBookBallistics.h"

void UZeroBookLibrary::ImpactAt(double MuzzleVelocityMps, double Bc, bool bG7, double SightHeightCm, double ZeroM, double RangeM, double CrosswindMps, double HeadwindMps,
	double TemperatureC, double PressureHpa, double Humidity, double SlopeDeg, double CantDeg, double DialUpMoa, double DialRightMoa,
	double& UpCm, double& RightCm, double& TimeS, double& SpeedMps)
{
	constexpr double Deg = ZeroBook::Pi / 180;
	ZeroBook::Shot Shot;
	Shot.MuzzleVelocityMps = MuzzleVelocityMps;
	Shot.Bc = Bc;
	Shot.bG7 = bG7;
	Shot.SightHeightM = SightHeightCm / 100;
	Shot.ZeroRangeM = ZeroM;
	Shot.Now = {TemperatureC, PressureHpa, Humidity};
	Shot.AtZero = Shot.Now;
	Shot.WindMps = {-HeadwindMps, 0, CrosswindMps};
	Shot.SlopeRad = SlopeDeg * Deg;
	Shot.CantRad = CantDeg * Deg;
	Shot.DialUpRad = DialUpMoa / 60 * Deg;
	Shot.DialRightRad = DialRightMoa / 60 * Deg;
	const ZeroBook::Impact Hit = ZeroBook::ImpactAt(Shot, RangeM);
	UpCm = Hit.UpM * 100;
	RightCm = Hit.RightM * 100;
	TimeS = Hit.TimeS;
	SpeedMps = Hit.SpeedMps;
}
