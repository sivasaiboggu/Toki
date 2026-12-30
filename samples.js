const samples={
 "Numeric functions":["fn calculate(a: number, b: number)\n  return a + b\nend\nsay calculate(10, 20)\n", "Export as WebAssembly."],
 "Seed sum":["fn total(values)\n  result = 0\n  for value in values\n    result += value\n  end\n  return result\nend\nsay total([6, 4, 1])\n", "Inspect in Compiler lab."],
 "Concurrent squares":["fn square(n: number)\n  return delay(100, n * n)\nend\nvalues = parallel(square, [2, 3, 4, 5])\nsay values\nsay sum(values)\n", "Change the delay in milliseconds."],

 "Calculator":["app Calculator\ntheme ink\nanimate rise\ntitle Calculator\nask First number as a\nask Second number as b\n\nbutton Add\n  show a + b\nbutton Subtract show a - b\nbutton Multiply show a * b\nbutton Divide show a / b\n","Try changing the theme."],
 "Orbit":["app Orbit\ntheme ink\nanimate rise\ncube Coral\ntitle Catch the comet\ntext Catch the comet ten times.\ngame comet\n","Try changing the theme."],

 "My API":["server Greetings\nget /api/health json {\"ok\":true,\"language\":\"Toki\"}\nget /api/hello/:name text Hello, {name}!\nget /api/search json {\"term\":\"{query.q}\"}\npost /api/greet json {\"message\":\"Welcome, {body.name}!\"}\n","Try a request.","","terminal"],
 "Pocket pet":[`# My first app
app Pocket Pet
scene meadow
pet cat

# Make it yours
title Mochi
text A little hungry, very happy.
score Love

# Tap to play
button Feed add 1
button Play add 2`,"Try pet fox or scene sunset.", "", "cat"],
 "My website":[`site Home
scene sunset
title Siva's journal
text My little corner of the web.
button About me open About

page About
theme peach
title Hello, I'm Siva!
text I make games and write code.
button Back open Home`,"Edit your name.", "", "site"],
 "To-do list":["app Today\ntheme sky\ntitle My day\ntasks Things to do","Add a task and tick it off.","","file"],
 "Score keeper":[`app Score
theme lemon
title Cricket practice
score Runs
button Four add 4
button Six add 6
button Restart reset`,"Change the points.", "", "bolt"],
 "Name game":[`app Greeting
theme sky
title Who's there?
input Your name
button Hello show Hi, {input}!`,"Type a name.", "", "hello"],
 "First words":["show Hello, world!\nrepeat 3 show I made this!", "Write anything after show.", "", "terminal"],
 "Hello, Toki":['# A tiny program\nname = "World"\nsay "Hello, ${name}!"\n\nrepeat 3 say "Hello, Toki!"','Replace "World" with your name and run the code.'],
 "Cricket dashboard":['# Runs per ball\nruns = [4, 1, 0, 6, 2, 6]\n\nsay "Total runs:", sum(runs)\nsay "Best ball:", max(runs)\nsay "Median:", median(runs)\nchart runs','Change a score and run again to redraw the chart.'],
 "Personal greeting":['name = ask "Your name?"\nsay "Welcome, ${name}!"','Type your name in Input before running.',"Sai"],
 "Fast loop":['x = 1\nrepeat 2000000\n  x = (x * 31 + 7) % 1000003\nend\nsay x','This bounded integer loop can run in WebAssembly.'],
 "Find the mistake":['score = 42\nsay scora','Run the program and use the hint to fix the variable name.'],
 "Cricket chase":['target = 18\nballs = [4, 1, 0, 6, 2, 6]\nscore = sum(balls)\nsay "Runs:", score\n\nif score >= target\n  say "You won!"\nelse\n  say "Needed:", target - score\nend','Change the last ball to 1. Can you still win?'],
 "Daily steps":['steps = [3200, 9400, 8700]\nfor n in steps\n  if n >= 8000\n    say "Goal reached!", n\n  end\nend\nsay "Average:", round(sum(steps) / len(steps))','Add another day to the list.'],
 "Functions":['fn square(n)\n  return n * n\nend\n\nfor n in [2, 4, 6, 8]\n  say n, "squared is", square(n)\nend','Change the function to calculate cubes.'],
 "Fibonacci":['a = 0\nb = 1\nrepeat 10 times\n  say a\n  next = a + b\n  a = b\n  b = next\nend','Increase the repeat count to 15.'],
 "Blank file":['','Start with say "Hello!"']
}
