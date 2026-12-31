#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "ZeroBookLibrary.generated.h"

/** The solver for Blueprints. Offsets come back in centimetres, the way Unreal measures. */
UCLASS()
class ZEROBOOK_API UZeroBookLibrary : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()

public:
	/** Up and right of the line of sight at the range. Crosswind is positive when it pushes the bullet to the right. */
	UFUNCTION(BlueprintPure, Category = "Zero Book")
	static void ImpactAt(double MuzzleVelocityMps, double Bc, bool bG7, double SightHeightCm, double ZeroM, double RangeM, double CrosswindMps, double HeadwindMps,
		double TemperatureC, double PressureHpa, double Humidity, double SlopeDeg, double CantDeg, double DialUpMoa, double DialRightMoa,
		double& UpCm, double& RightCm, double& TimeS, double& SpeedMps);
};
