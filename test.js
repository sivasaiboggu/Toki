const assert=require("node:assert/strict")
const {run}=require("./toki")
const ok=[
 ['say 1 + 2 * 3','7'],['say (1 + 2) * 3','9'],['say "Hello", "Sai"','Hello Sai'],
 ['x = 0\nrepeat 4 times\n x = x + 1\nend\nsay x','4'],
 ['say sum([4,1,0,6,2,6])','19'],['say [2,4][1]','4'],
 ['if false\nsay 1\nelse\nsay 2\nend','2'],
 ['for i in [1,2]\nsay i\nend','1\n2'],
 ['fn fact(n)\nif n <= 1\nreturn 1\nend\nreturn n * fact(n-1)\nend\nsay fact(6)','720'],
 ['say upper("toki"), lower("ABC"), len("🌙")','TOKI abc 1'],
 ['say min([1,2]),max([3,5]),abs(-4),round(2.5)','1 5 4 3'],
 ['say true and not false','true'],['say "#safe" # comment','#safe'],
 ['say "a" + "b"','ab'],['పేరు = "Sai"\nsay పేరు','Sai'],
 ['say 17 % 5','2'],['say false and 1 / 0','false'],['say "__proto__"','__proto__']
]
const bad=['say 1/0','say 1%0','say [] [0]','say missing','say process.exit()','say constructor("oops")','say "unfinished','repeat -1\nend','return 1','if true\nsay 2','say 1 + "x"','say 1; alert()','fn a(x,x)\nend','repeat 5000001\nend','say min([])','say []["constructor"]','say globalThis','say 1 = 1']
for(const [s,result] of ok)assert.equal(run(s),result+"\n")
for(const s of bad)assert.throws(()=>run(s))
console.log(ok.length+bad.length,"checks passed")
