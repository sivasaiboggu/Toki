const samples={
 "Knot":["create knot\nmorph bloom every 4\ncolor gold\nrotate slowly\nfollow mouse\n","Tap a shape to change the code."],
 "Bloom":["create bloom\ncolor coral\nrotate slowly\nfollow mouse\n","Tap a shape to change the code."],
 "Helix":["# Change the shape, then press Run\ncreate helix\ncolor ice\nrotate slowly\nfollow mouse\n","Try the scene controls below your code."],
 "Volley":["title Volley\ntheme ink\ntext Return the ball five times. Move with the pointer or arrow keys.\ngame volley 5\n","Use the arrow keys or drag to move."],
 "Drift":["create sphere\ncolor coral\nrotate slowly\nfollow mouse\n","Move over the sphere."],
 "Prism":["website Prism\nlayout studio\ntheme ink\nanimate rise 850 100\nletters\nmagnetic\non scroll reveal\nbrand Prism\u00ae\nnav Programme opens Programme\nhero 01 / Kinetic studies | Light in transit | Move across the glass to bend the bands of light. Each frame is drawn in your browser.\nshader aurora\nbutton View programme opens Programme\nsection Three studies\ncard 01 / Refraction | Glass | Follow a ribbon of colour across the surface.\ncard 02 / Rhythm | Phase | Watch intersecting waves slip in and out of sync.\ncard 03 / Motion | Drift | Trace a field of points as they turn in space.\nfooter Prism  /  Made with Toki\n\npage Programme\nlayout editorial\ntheme peach\nanimate sweep 700 80\nbrand Prism\u00ae\nnav Back opens Prism\nhero 02 / Programme | Phase shifts | A second arrangement of the same light. Drag across the image to move the centre.\nshader ember\nbutton Back to study opens Prism\n","Move across the light field, then open the programme."],
 "Pulse":["particles\n","Select Ring or Wave, or drag to rotate."],
 "Interval":["app Interval\ntimer 25 | 5 | Deep work\n", "Edit the task and press Start."],
 "Motif":["site Motif\ndescription A collection of kinetic sculptures made with Toki.\nsculpt Helix | loop | vermilion | A continuous ribbon of fine discs, turning through its own shadow.\nsculpt Bloom | flower | cobalt | Six lobes open and close as the curve turns around its centre.\nsculpt Fold | knot | jade | One strand crosses itself, folding space into a shifting knot.\n", "Drag to turn a sculpture."],
 "Flux":["site Flux\ndescription Design a flowing line print and save it as a high-resolution PNG.\nweave Afterglow | ember | 72 | 48\n", "Try ocean, citrus or iris."],
 "Surface Lab":["site Surface Lab\nlayout studio\ntheme ink\nbrand Surface Lab\nnav Wave open Waves\nheadline Ripple\nsubtitle Drag the slider to rotate the mesh.\nsurface ripple\npage Waves\nlayout studio\ntheme ink\nbrand Surface Lab\nnav Ripple open Surface Lab\nheadline Waves\nsurface wave\n", "Try surface saddle."],
 "Easy math":["let points be 10\n3 times\n  add 5 to points\nend\nsubtract 2 from points\ncalculate points\n", "Change the numbers and press Run."],
 "Predict a score":["let hours be [1, 2, 3, 4]\nlet scores be [42, 49, 56, 63]\nmodel = fit(hours, scores)\nsay predict(model, 5)\n", "Change the numbers and press Run."],
 "Forma prints":["site Forma\nlayout gallery\ndescription Explore six geometric prints from Forma, a small digital print studio.\nbrand Forma\u00ae\nnav About open Studio\nhero Print archive   /   01\u201406 | Shape studies. | An ongoing collection of digital prints exploring rhythm, colour and negative space.\nposter Motion | Signal | wave | A single frequency folds back into itself.\nposter Geometry | Noon | sun | A study of shadows under the midday sun.\nposter Motion | Drift | tide | Lines trace a current moving across a still surface.\nposter Geometry | Interval | arch | A sequence of doorways in terracotta and ink.\nposter Motion | Pulse | pulse | Two orbits collide on a field of chartreuse.\nposter Geometry | Eclipse | moon | A pale circle slips behind the horizon.\nfooter Forma   /   Digital print studio\npage Studio\nlayout editorial\ntheme peach\nbrand Forma\u00ae\nnav Archive open Forma\nhero Studio notes | Made with code. | Each print begins as a small set of drawing instructions. Change the last two colours, move one curve and a new composition emerges.\nart orbit\nbutton Explore the prints open Forma\n", "Select a print to download it."],
 "Student class":["class Student\n  name: text\n  marks: number\n  fn passed()\n    return marks >= 40\n  end\n  fn bonus(points) = marks + points\nend\n\nfn pair<T>(a: T, b: T) = (a, b)\nstudent = Student(\"Siva\", 92)\nsay student.name, student.passed()\nresult: tuple = pair(student.marks, student.bonus(5))\nsay result\n", "Change the passing mark."],
 "Student records":["student = {name: \"Siva\", scores: [88, 96], skills: [\"Python\", \"Toki\"]}\nsay student.name, mean(student.scores)\nsay union(student.skills, [\"Toki\", \"JavaScript\"])\ntry\n  say student.email\ncatch message\n  say message\nend\n", "Try adding an email field."],
 "Developer portfolio":["site Portfolio\nlayout studio\ntheme ink\nbrand Siva Sai\nnav Projects open Projects\nhero Developer   /   India | I build tools for curious people. | My work brings programming, design and machine learning together.\nart orbit\nbutton Browse projects open Projects\nlink GitHub visit https://github.com/sivasaiboggu\nfooter Made with Toki\n\npage Projects\nlayout studio\ntheme ink\nbrand Siva Sai\nnav Home open Portfolio\nsection Selected projects\ncard 01 | Toki | A programming language with an interactive studio.\ncard 02 | SkyGlide | A voice assistant for Windows.\ncard 03 | GrievanceGrid | A platform for tracking civic issues.\nbutton View Toki visit https://github.com/sivasaiboggu/Toki\n", "Edit the hero, then export as HTML."],
 "Atlas journal":["site Atlas\nlayout editorial\ntheme peach\nanimate rise\nbrand Atlas / Field Notes\nnav Journal open Atlas\nnav About open About\nhero Issue 01   \u2022   The coast | Where the land meets the sea. | A small journal of slow journeys, quiet places and the people who call them home.\nart coast\nsection Inside this issue\ncard 01 / Travel | The last ferry | An overnight crossing to a village with no roads.\ncard 02 / Design | Built by the wind | A closer look at the shapes of coastal homes.\ncard 03 / Food | At the harbour | Breakfast with the first boats back from sea.\nfaq When is the next issue? | A new collection arrives every season.\nbutton Meet the editors open About\nfooter Atlas   /   Independent publishing\n\npage About\nlayout editorial\ntheme peach\nbrand Atlas / Field Notes\nnav Journal open Atlas\nhero About | Small team, long walks. | We are two friends collecting stories from the edge of the map.\nbutton Back to the journal open Atlas\n", "Edit the hero, then export as HTML."],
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
