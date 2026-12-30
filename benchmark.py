"""Run from project root. Requires Node, Python 3, and g++."""
from subprocess import check_output as call
import time, statistics, tempfile, pathlib, platform, random
with tempfile.TemporaryDirectory() as d:
    path=pathlib.Path(d)/"bench"
    call(["g++","-O3","-x","c++","-o",str(path),"-"],input=b"""
#include <cstdio>
int main(){int x=1;for(int i=0;i<2000000;i++)x=(x*31+7)%1000003;printf("%d",x);}
""")
    native=str(path)+"-toki"
    call(["node","cli.js","build","examples/loop.toki",native])
    cases={"Toki-native":[native],"Toki-CLI":["node","cli.js","examples/loop.toki"],
           "JS":["node","-e","let x=1;for(let i=0;i<2000000;i++)x=(x*31+7)%1000003;console.log(x)"],
           "Python":["python3","-c","x=1\nfor _ in range(2000000):x=(x*31+7)%1000003\nprint(x)"],
           "C++":[str(path)]}
    print(platform.system(),platform.machine(),platform.python_version(),call(["node","-v"]).decode().strip(),call(["g++","--version"]).decode().splitlines()[0])
    expected=call(cases["Python"]).strip()
    print("Result",expected.decode())
    timings={k:[] for k in cases}
    order=list(cases)
    rng=random.Random(42)
    for r in range(31):
        rng.shuffle(order)
        for k in order:
            start=time.perf_counter()
            result=call(cases[k]).strip()
            elapsed=(time.perf_counter()-start)*1000
            if result!=expected:raise ValueError(k)
            if r:timings[k].append(elapsed)
    for k,t in timings.items():print(k,"median",round(statistics.median(t),2),"ms","p95",round(sorted(t)[28],2),"ms",list(map(lambda n:round(n,2),t)))
