using UnrealBuildTool;

public class ZeroBookGame : ModuleRules
{
	public ZeroBookGame(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "ZeroBook" });
	}
}
