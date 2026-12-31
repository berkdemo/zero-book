#!/bin/sh
# The C++ solver for Unreal against the numbers of the TypeScript solver. Fails above 0.02 cm.
set -e
cd "$(dirname "$0")/.."
npm run -s export:unreal > /dev/null
out=$(mktemp)
c++ -std=c++17 -Wall -Wextra -Werror -O2 unreal/Tests/solver_test.cpp -o "$out"
node -e 'for (const r of JSON.parse(require("fs").readFileSync("unreal/Data/DT_SolverChecks.json"))) console.log(r.RangeM, r.CrosswindMps, r.CantDeg, r.DropCm, r.DriftCm)' | "$out" | awk '{ print ($1 == 21 && $2 <= 0.02 ? "ok  " : "FAIL"), $1 " rows, worst gap " $2 " cm"; exit !($1 == 21 && $2 <= 0.02) }'
rm -f "$out"
