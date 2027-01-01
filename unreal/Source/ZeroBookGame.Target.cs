using UnrealBuildTool;

public class ZeroBookGameTarget : TargetRules
{
	public ZeroBookGameTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game;
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		ExtraModuleNames.Add("ZeroBookGame");
	}
}
