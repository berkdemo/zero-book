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
	FString Key;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Value = 0.0;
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
	TArray<FZeroBookSuppressorsRowDb> Db;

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

/** DT_Muzzles.json */
USTRUCT(BlueprintType)
struct FZeroBookMuzzlesRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Threads;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Calibers;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightOz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RecoilCut = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

USTRUCT(BlueprintType)
struct FZeroBookThreadsRowPairs
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Items;
};

/** DT_Threads.json */
USTRUCT(BlueprintType)
struct FZeroBookThreadsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookThreadsRowPairs> Pairs;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightOz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Stocks.json */
USTRUCT(BlueprintType)
struct FZeroBookStocksRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Kind;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Fits;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double CheekIn = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightOz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Fixed = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Slings.json */
USTRUCT(BlueprintType)
struct FZeroBookSlingsRow : public FTableRowBase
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
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PriceUsd = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Instruments.json */
USTRUCT(BlueprintType)
struct FZeroBookInstrumentsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Brand;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Kind;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ReachYd = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double TreeYd = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ErrorYd = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WeightOz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PriceUsd = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Verified = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unverified;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Source;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double MagMin = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double MagMax = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double LinkYd = 0.0;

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

USTRUCT(BlueprintType)
struct FZeroBookRifleAmmoRowBcAlt
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Bc = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString DragModel;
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
	FZeroBookRifleAmmoRowBcAlt BcAlt;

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
	FVector From = FVector::ZeroVector;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector To = FVector::ZeroVector;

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
	FVector From = FVector::ZeroVector;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector To = FVector::ZeroVector;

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
	FVector Location = FVector::ZeroVector;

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
	FVector Location = FVector::ZeroVector;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_RangeMaps.json */
USTRUCT(BlueprintType)
struct FZeroBookRangeMapsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Status;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Place;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Blurb;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<double> DistancesM;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SunIntensity = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Exposure = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Ground;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool CoveredLine = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DefaultWindMps = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DefaultWindClock = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Gust = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double HeatHaze = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double AltitudeM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Humidity = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double LatitudeDeg = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double HeadingDeg = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor SunColor = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor SkyColor = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor FogColor = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor HemiSkyColor = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor HemiGroundColor = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double FogNearCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double FogFarCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector ToSun = FVector::ZeroVector;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double TemperatureMorningC = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double TemperatureMiddayC = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double TemperatureEveningC = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Surfaces.json */
USTRUCT(BlueprintType)
struct FZeroBookSurfacesRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor BaseColor = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Roughness = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Metalness = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Wear = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Photo;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PerM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

USTRUCT(BlueprintType)
struct FZeroBookLandsRowTrees
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Model;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Size = 0.0;
};

USTRUCT(BlueprintType)
struct FZeroBookLandsRowTones
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Model;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor Color = FLinearColor::Black;
};

USTRUCT(BlueprintType)
struct FZeroBookLandsRowMore
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Model;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Count = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Size = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double FromCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ToCm = 0.0;
};

/** DT_Lands.json */
USTRUCT(BlueprintType)
struct FZeroBookLandsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Seed = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Cover = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Woods = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ClearM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WoodsToM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool BackRow = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Wear = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double LaneHalfM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Relief = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double BoulderCount = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Dry = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Patch;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Tuft;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<double> Lanes;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookLandsRowTrees> Trees;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Boulders;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor TintGreen = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor TintStraw = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookLandsRowTones> Tones;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor Lawn = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor Worn = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor LaneTint = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor HillWoods = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FLinearColor HillMeadow = FLinearColor::Black;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double HillHeight = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RidgeDensity = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RidgeConifers = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double RidgeTreeCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookLandsRowMore> More;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SeaFromM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Snow = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_RangeGrounds.json */
USTRUCT(BlueprintType)
struct FZeroBookRangeGroundsRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Map;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Kind;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double YawDeg = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SizeXCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SizeYCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector Location = FVector::ZeroVector;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Plate = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FVector> Points;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

/** DT_Ambience.json */
USTRUCT(BlueprintType)
struct FZeroBookAmbienceRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Map;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Hour;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Birds = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double BirdRate = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Wind = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WindHz = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Insects = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

USTRUCT(BlueprintType)
struct FZeroBookStagesRowParts
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double DistanceM = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Target;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Position;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Shots = 0.0;
};

/** DT_Stages.json */
USTRUCT(BlueprintType)
struct FZeroBookStagesRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Title;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Brief;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString MapId;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString TimeOfDay;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Weather;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WindMps = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double WindClock = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Gust = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double Seed = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double ParS = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Scoring;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double PointsPerHit = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double MoveS = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookStagesRowParts> Parts;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Calibers;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool OneRifle = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FZeroBookText Basis;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FString> Unknown;
};

USTRUCT(BlueprintType)
struct FZeroBookRifleShapesRowSolids
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Part;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FString Surface;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	bool Round = false;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	FVector Center = FVector::ZeroVector;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SizeXCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SizeYCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double SizeZCm = 0.0;
};

/** DT_RifleShapes.json */
USTRUCT(BlueprintType)
struct FZeroBookRifleShapesRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double LengthCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	double BarrelCm = 0.0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
	TArray<FZeroBookRifleShapesRowSolids> Solids;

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
	double CantDeg = 0.0;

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
