// Reads "range cross cant up right" lines on stdin and holds the C++ solver against them. Run through e2e/unreal.sh.
#include <cstdio>

#include "../Plugins/ZeroBook/Source/ZeroBook/Public/ZeroBookBallistics.h"

int main()
{
	double Range, Cross, Cant, Up, Right, Worst = 0;
	int Rows = 0;
	while (std::scanf("%lf %lf %lf %lf %lf", &Range, &Cross, &Cant, &Up, &Right) == 5)
	{
		ZeroBook::Shot Shot;
		Shot.WindMps.Z = Cross;
		Shot.CantRad = Cant * ZeroBook::Pi / 180;
		const ZeroBook::Impact Hit = ZeroBook::ImpactAt(Shot, Range);
		Worst = std::fmax(Worst, std::fmax(std::fabs(Hit.UpM * 100 - Up), std::fabs(Hit.RightM * 100 - Right)));
		++Rows;
	}
	std::printf("%d %.4f\n", Rows, Worst);
}
