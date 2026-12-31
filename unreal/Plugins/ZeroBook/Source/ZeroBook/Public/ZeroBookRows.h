// Written by npm run export:unreal. Do not edit by hand.
#pragma once

#include "CoreMinimal.h"
#include "Engine/DataTable.h"
#include "ZeroBookRows.generated.h"

/** A line in both languages. */
USTRUCT(BlueprintType)
struct FZeroBookText
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Tr;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString En;
};

/** DT_Rifles.json */
USTRUCT(BlueprintType)
struct FZeroBookRiflesRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Caliber;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double BarrelIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double TwistIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightLb = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SightHeightIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString AmmoId;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Category;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Action;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Stock;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double OalIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Thread;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PriceUsd = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool MadeInUkraine = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Scopes.json */
USTRUCT(BlueprintType)
struct FZeroBookScopesRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double MagMin = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double MagMax = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Unit;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ClickValue = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<double> ClickChoices;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString FocalPlane;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ParallaxYd = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool ParallaxFixed = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Reticles;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double TravelMoa = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double MoaPerRev = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Capped = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool ZeroStop = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double TrackingError = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double TubeMm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightOz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PriceUsd = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WindageMoa = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

USTRUCT(BlueprintType)
struct FZeroBookSuppressorsRowDb
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double .223 Rem / 5.56 = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double .308 Win = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double 6.5 Creedmoor = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double .300 Win Mag = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double .338 Lapua = 0.0;
};

/** DT_Suppressors.json */
USTRUCT(BlueprintType)
struct FZeroBookSuppressorsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightOz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double LengthIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightG = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double LengthCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DiameterCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Thread;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Mount;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Baffles = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Chambers = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool BaffleAdjustable = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool FullAutoRated = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PriceUah = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double VelocityDeltaMps = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PoiShiftMoa = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool MadeInUkraine = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Calibers;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookSuppressorsRowDb Db;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PriceUsd = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ReductionDb = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Lasers.json */
USTRUCT(BlueprintType)
struct FZeroBookLasersRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ClickMoa = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightOz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double HeightIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Mounts.json */
USTRUCT(BlueprintType)
struct FZeroBookMountsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SightHeightIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<double> TubeMm;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double CantMoa = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Supports.json */
USTRUCT(BlueprintType)
struct FZeroBookSupportsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Kind;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Style;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Attach;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double MinHeightIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double MaxHeightIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightOz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double TiltDeg = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PanDeg = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Feet;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Adapters.json */
USTRUCT(BlueprintType)
struct FZeroBookAdaptersRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Attach;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightOz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

USTRUCT(BlueprintType)
struct FZeroBookRifleAmmoRowSource
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Date;
};

/** DT_RifleAmmo.json */
USTRUCT(BlueprintType)
struct FZeroBookRifleAmmoRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Caliber;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double BulletWeightGr = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DiameterIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double MuzzleVelocityMps = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Bc = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString DragModel;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookRifleAmmoRowSource Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Pistols.json */
USTRUCT(BlueprintType)
struct FZeroBookPistolsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Caliber;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double BarrelMm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightG = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PullN = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SightRadiusMm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Capacity = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool WithMagazine = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_PistolAmmo.json */
USTRUCT(BlueprintType)
struct FZeroBookPistolAmmoRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Caliber;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightGr = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Mps = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Bc = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_PistolSights.json */
USTRUCT(BlueprintType)
struct FZeroBookPistolSightsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DotMoa = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<double> WindowMm;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

USTRUCT(BlueprintType)
struct FZeroBookPistolDrillsRowFaces
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Kind;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DistanceM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double X = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Y = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double W = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double H = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Need = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Stop = false;
};

/** DT_PistolDrills.json */
USTRUCT(BlueprintType)
struct FZeroBookPistolDrillsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Brief;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookPistolDrillsRowFaces> Faces;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ParS = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Rounds = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Basis;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ReloadAfter = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double MoveAfter = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_NightDevices.json */
USTRUCT(BlueprintType)
struct FZeroBookNightDevicesRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Kind;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<double> Sensor;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PitchUm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double FocalMm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<double> Mag;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DetectM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Hz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

USTRUCT(BlueprintType)
struct FZeroBookTargetsRowRings
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Value = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DiameterM = 0.0;
};

/** DT_Targets.json */
USTRUCT(BlueprintType)
struct FZeroBookTargetsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WidthM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double HeightM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double GridM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Kind;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookTargetsRowRings> Rings;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double FaceDistanceM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Round = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double XRingM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double BlackM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

USTRUCT(BlueprintType)
struct FZeroBookAnimalsRowCoat
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Back;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Belly;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Legs;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Rump;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Nose;
};

USTRUCT(BlueprintType)
struct FZeroBookAnimalsRowBones
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector From;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector To;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RadiusFrom = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RadiusTo = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Flat = 0.0;
};

USTRUCT(BlueprintType)
struct FZeroBookAnimalsRowOrgans
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Zone;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector From;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector To;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RadiusFrom = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RadiusTo = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Flat = 0.0;
};

/** DT_Animals.json */
USTRUCT(BlueprintType)
struct FZeroBookAnimalsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ShoulderHeightCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RunCmS = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookAnimalsRowCoat Coat;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookAnimalsRowBones> Bones;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookAnimalsRowBones> Antlers;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookAnimalsRowOrgans> Organs;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Wounds.json */
USTRUCT(BlueprintType)
struct FZeroBookWoundsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RunM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DeadS = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Blood;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double GapM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Clean = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_ValleyStands.json */
USTRUCT(BlueprintType)
struct FZeroBookValleyStandsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Position;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector Location;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_ValleyTargets.json */
USTRUCT(BlueprintType)
struct FZeroBookValleyTargetsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Stand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Kind;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RangeM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SlopeDeg = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector Location;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Sources.json */
USTRUCT(BlueprintType)
struct FZeroBookSourcesRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Url;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Kind;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Checked;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Note;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_SolverChecks.json */
USTRUCT(BlueprintType)
struct FZeroBookSolverChecksRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RangeM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double CrosswindMps = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ZeroM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SightHeightCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DropCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DriftCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double TimeS = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SpeedMps = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};
