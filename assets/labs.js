export const labs={
 "html": [
  [
   "<main><h1>Courses</h1><section><h2>SQL</h2></section></main>",
   "Build a timetable with a header, navigation, main area and footer. Add a skip link to main.",
   "Press Tab and activate the first link. Focus should move past navigation to the timetable."
  ],
  [
   "<a href=\"../notes/sql.pdf\">Read the SQL notes</a>",
   "From courses/index.html, link to notes/sql.pdf in the parent project. Add an ordered list of three lessons.",
   "Move the entire project to another directory. The link should still resolve without an absolute path."
  ],
  [
   "<img src=\"chart.png\" alt=\"Pass rate rose from 60% to 80%\">",
   "Create a figure with a chart, a meaningful text alternative, a caption and a decorative icon.",
   "Disable images. The direction and size of the change should remain clear without repeating the caption."
  ],
  [
   "<tr><th scope=\"col\">Course</th><th scope=\"col\">Seats</th></tr>",
   "Build a three-row course table with column headings, row headings and a descriptive caption.",
   "Every numeric cell should have both a course and a measure. Do not use a table to arrange page layout."
  ],
  [
   "<label for=\"mail\">Email</label>\n<input id=\"mail\" type=\"email\" required>",
   "Create an enrollment form requiring a name, email and course selection. Add a real submit button.",
   "Click each label and try submitting an empty form. Focus should follow the label, and invalid fields must block submission."
  ]
 ],
 "css": [
  [
   ".card { color: navy; }\n#featured { color: teal; }",
   "Apply both selectors to one paragraph. Reverse their order, then replace the ID selector with another class.",
   "Teal wins in either order with the ID. Equal class selectors let the last rule win."
  ],
  [
   ".tile { width: 300px; padding: 20px; border: 2px solid; box-sizing: border-box; }",
   "Render two tiles with the same dimensions, changing only box-sizing. Inspect their bounding rectangles.",
   "The content-box tile is 344px wide and the border-box tile is 300px, assuming no external sizing constraints."
  ],
  [
   "nav { display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; }",
   "Build a navigation bar with a logo, three links and an action aligned to the end using margin-inline-start.",
   "At narrow widths links should wrap without hiding the action or causing horizontal scroll."
  ],
  [
   ".cards { display:grid; gap:16px; grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr)); }",
   "Create seven cards of unequal text length. Let the browser choose the number of columns.",
   "At 500px two 220px tracks fit with a gap. At 200px a single track must not overflow."
  ],
  [
   ".page { display:grid; }\n@media (min-width:720px) { .page { grid-template-columns:1fr 2fr; } }",
   "Build a responsive sidebar and test a visible focus style on each link. Compare layouts at 719 and 720px.",
   "Only the wider view should show two columns. Tab through both views and verify focus never disappears."
  ]
 ],
 "bootstrap": [
  [
   "<div class=\"d-none d-md-block\">Desktop tools</div>",
   "Include Bootstrap 5 and create a toolbar whose long label appears only on medium and wider screens.",
   "The default md breakpoint starts at 768px. Keep a usable short label on smaller screens."
  ],
  [
   "<div class=\"row\"><div class=\"col-12 col-md-6\">A</div><div class=\"col-12 col-md-6\">B</div></div>",
   "Build three course cards that stack on small screens and share a row equally at large sizes.",
   "Use col-lg-4 for each card. Their combined span should be 12 without an unintended fourth row."
  ],
  [
   "<section class=\"p-3 mt-2 rounded shadow-sm\">Summary</section>",
   "Make a card with small padding on narrow screens and larger padding from md. Avoid inline spacing styles.",
   "Compare computed padding before and after md. A later class in markup does not guarantee precedence."
  ],
  [
   "<button data-bs-toggle=\"modal\" data-bs-target=\"#info\">Details</button>",
   "Build an accessible course details modal with a labelled title, a close button and a keyboard trigger.",
   "Open with Enter, close with Escape and check that focus returns to the trigger."
  ],
  [
   ".btn-campus { --bs-btn-bg:#064e46; --bs-btn-color:white; }",
   "Apply a custom class after the Bootstrap stylesheet. Define normal, hover and focus styles for a call to action.",
   "Confirm unrelated buttons stay unchanged and the text remains readable in every state."
  ]
 ],
 "js": [
  [
   "const score = Number(\"80\");\nconsole.log(Number.isFinite(score) && score >= 80);",
   "Write a grading function for a score from 0 to 100. Reject blanks and invalid numbers before evaluating the pass mark.",
   "79 fails, 80 passes, and an empty string or 101 should return an input error."
  ],
  [
   "function counter(){ let n=0; return () => ++n; }\nconst next=counter(); console.log(next(),next());",
   "Create independent counters for two courses. Add a reset method without exposing a mutable global variable.",
   "The first counter should reach two while the second still starts at one. Resetting one must not change the other."
  ],
  [
   "const marks=[55,80,92];\nconsole.log(marks.filter(n=>n>=80).map(n=>n+\"%\"));",
   "Filter an array of student objects to passing results and return names sorted alphabetically.",
   "The example returns 80% and 92%. Verify that the original array retains all three numbers."
  ],
  [
   "list.addEventListener(\"click\",e=>{ const b=e.target.closest(\"button\"); if(b) b.disabled=true; });",
   "Add a task list with delegated completion buttons. Insert a new task after registering the listener.",
   "The new button must work immediately. Clicking empty space must not change any task."
  ],
  [
   "async function load(url){ const r=await fetch(url); if(!r.ok) throw Error(String(r.status)); return r.json(); }",
   "Load a local JSON file and show loading, success, empty and failure states. Clear the spinner in finally.",
   "Test a missing file and malformed JSON. Both should display a helpful error without an unhandled rejection."
  ]
 ],
 "ts": [
  [
   "const title: string = \"Courses\";\n// tsc --strict --noEmit app.ts",
   "Enable strict checking and declare a nullable course name. Add a fallback before converting it to uppercase.",
   "Calling toUpperCase directly on a possibly null value should fail compilation. Guarding the value should pass."
  ],
  [
   "function percent(n:number,total:number):number { return total ? 100*n/total : 0; }",
   "Write a typed function returning a numeric grade and a second function formatting that result as text.",
   "Passing 3 and 4 should produce 75 and then 75%. Keep string formatting out of the calculation."
  ],
  [
   "interface Course { id:string; title:string; seats?:number }\nconst item:Course={id:\"sql\",title:\"SQL\"};",
   "Define an Enrollment interface that extends Course with a student ID and a completion flag.",
   "A value without student ID must fail checking. A missing optional seat count should be accepted."
  ],
  [
   "type Result={ok:true; value:number}|{ok:false; message:string};\nconst show=(r:Result)=>r.ok ? String(r.value) : r.message;",
   "Model loading, success and error states with a discriminated union. Render each branch in a switch.",
   "Only the success branch should expose data. Add a never check to catch an unhandled future state."
  ],
  [
   "function first<T>(items:T[]):T|undefined { return items[0]; }",
   "Write a generic last function and call it with numbers, strings and an empty typed array.",
   "The inferred result should preserve the element type plus undefined. Do not replace T with any."
  ]
 ],
 "react": [
  [
   "function Card({title}) { return <h2>{title}</h2>; }\n<Card title=\"PostgreSQL\" />",
   "Build CourseCard with title, progress and an onOpen callback. Render two cards using different inputs.",
   "Each button should report its own course ID. Updating the parent should update both displays."
  ],
  [
   "{courses.map(c=><Card key={c.id} title={c.title} />)}",
   "Build a list containing editable inputs, change one input and then reverse the order.",
   "With stable IDs the edit stays with its course. Compare the behavior after switching to index keys."
  ],
  [
   "const [n,setN]=useState(0);\nconst addTwo=()=>{setN(x=>x+1);setN(x=>x+1)};",
   "Build a completed-topic counter with increase, decrease and reset controls. Clamp it to a valid range.",
   "One addTwo call should advance from 0 to 2. Verify decrease never produces a negative number."
  ],
  [
   "useEffect(()=>{const id=setInterval(tick,1000);return ()=>clearInterval(id)},[tick]);",
   "Implement a study timer with a pause control and cleanup on unmount. Use a stable callback or functional update.",
   "Switch pages twice. The timer must not accelerate or keep running after removal."
  ],
  [
   "function useToggle(){const [on,set]=useState(false);return [on,()=>set(v=>!v)]}",
   "Use the hook for two independent details panels. Add a configurable initial value.",
   "Opening the first panel should leave the second unchanged. Keep hook calls outside conditionals."
  ]
 ],
 "next": [
  [
   "export default function Layout({children}) { return <section>{children}</section> }",
   "Add a courses layout and two sibling routes. Place a persistent navigation menu in the layout.",
   "Navigate with Link and confirm that both pages use the same surrounding menu."
  ],
  [
   "// app/courses/[slug]/page.js\nexport default async function Page({params}){const {slug}=await params;return <h1>{slug}</h1>}",
   "Create detail pages from an array of course slugs. Call notFound for a missing slug.",
   "The path /courses/sql should identify SQL. A nonexistent course should show a 404 page."
  ],
  [
   "'use client'\nimport {useState} from 'react';\nexport default function Like(){const [n,set]=useState(0);return <button onClick={()=>set(n+1)}>{n}</button>}",
   "Render course information on the server and add a client-side favourite button.",
   "The button must work after hydration. Server-only credentials must stay out of client props."
  ],
  [
   "// app/courses/loading.js\nexport default function Loading(){return <p role=\"status\">Loading courses...</p>}",
   "Simulate a delayed request and create distinct loading and error states for it.",
   "A delay displays the fallback and then the result. A thrown error should offer recovery."
  ],
  [
   "// app/api/courses/route.js\nexport async function GET(){return Response.json([{id:\"sql\"}])}",
   "Add a GET endpoint that filters an in-memory list by a query parameter and returns JSON.",
   "A known title should return matching rows. A valid query with no matches should return an empty list."
  ]
 ],
 "spring": [
  [
   "var ctx = new AnnotationConfigApplicationContext(AppConfig.class);\nvar service = ctx.getBean(CourseService.class);\nctx.close();",
   "Register a CourseService with a configuration class. Retrieve it by type and call a method that lists courses.",
   "The service should resolve exactly once without manual construction. Removing its registration should make lookup fail."
  ],
  [
   "@Service class Catalog { private final Store store;\n  Catalog(Store store) { this.store = store; }\n}",
   "Create a Store interface and two implementations. Select one using a qualifier and inject it into Catalog.",
   "With two unqualified candidates the container reports ambiguity. A matching qualifier selects the requested implementation."
  ],
  [
   "@Bean @Scope(\"prototype\")\nDraft draft(){ return new Draft(); }",
   "Retrieve a singleton twice and a prototype twice from one context. Compare object references.",
   "Singleton lookups should match by identity. Prototype lookups should differ. Keep mutable user data out of shared services."
  ],
  [
   "interface CourseStore { Optional<Course> find(long id); }\n// The service decides how to handle an empty result.",
   "Implement an in-memory CourseStore and write a service that rejects enrollment when no seats remain.",
   "A missing course and a full course should produce different results. Neither should create an enrollment."
  ],
  [
   "CourseStore fake = id -> Optional.empty();\nvar catalog = new Catalog(fake);",
   "Write unit tests covering an existing course, an absent course and a full course. Use constructor injection without starting Spring.",
   "The unit tests must run without database configuration or network access and each failure should identify one business rule."
  ]
 ],
 "boot": [
  [
   "./mvnw dependency:tree\n./mvnw spring-boot:run",
   "Generate a Java web project with Spring Web. Add a GET endpoint returning a short JSON greeting.",
   "Call it locally and check both the HTTP status and content type. The application should start without a separately installed server."
  ],
  [
   "# application-dev.properties\nserver.port=8081\n# Activate with SPRING_PROFILES_ACTIVE=dev",
   "Create two profiles with distinct ports and a display label. Read the label with configuration properties.",
   "Run both profiles separately and confirm each endpoint reports the intended label and listens on the correct port."
  ],
  [
   "record Registration(@NotBlank String name, @Email @NotBlank String email) {}",
   "Build a POST endpoint validating a registration DTO. Return field-specific failures without exposing internal stack traces.",
   "Valid input should reach the service. An empty name or malformed address should return HTTP 400."
  ],
  [
   "@ExceptionHandler(NoSuchElementException.class)\nResponseEntity<Void> missing(){ return ResponseEntity.notFound().build(); }",
   "Add a global exception mapper with distinct responses for a missing course and a duplicate registration.",
   "A missing course returns 404 and a duplicate returns 409. Test both with MockMvc."
  ],
  [
   "management.endpoints.web.exposure.include=health\nmanagement.endpoint.health.show-details=never",
   "Add Actuator and an integration test that queries the local health endpoint at startup.",
   "Expect a successful health response when dependencies are ready. Confirm private connection details are absent."
  ]
 ],
 "rest": [
  [
   "GET /courses/42\nGET /courses/42/enrollments\nPOST /courses/42/enrollments",
   "Implement a small router for listing, creating and retrieving enrollments. Keep collection and item routes separate.",
   "Two consecutive reads should leave the collection unchanged. Creation should return an address for the new record."
  ],
  [
   "HTTP/1.1 201 Created\nLocation: /courses/42\nContent-Type: application/json\n\n{\"id\":42}",
   "Write tests for successful creation, malformed input and a missing resource. Check schema as well as status.",
   "Use 201, 400 and 404 respectively. Do not send a success status for a failed operation."
  ],
  [
   "GET /courses?after=42&limit=10\nSELECT * FROM courses WHERE id > 42 ORDER BY id LIMIT 10;",
   "Implement cursor-based pagination over 23 sorted records with a limit of ten. Return a next cursor when more rows exist.",
   "The pages should have 10, 10 and 3 items. Check for duplicate IDs and a missing last item."
  ],
  [
   "const canEdit = actor.role === \"admin\" && actor.enabled;\nif (!canEdit) return res.sendStatus(403);",
   "Add an authorization rule to a local course editor. Write tests for an enabled admin, a student and a disabled admin.",
   "Only the enabled administrator should succeed. Changing a client-side button alone cannot grant server access."
  ],
  [
   "openapi: 3.0.3\ninfo: {title: Course API, version: \"1.0\"}\npaths: {}",
   "Extend this contract with a GET course route, a required path parameter and 200 and 404 response schemas.",
   "Validate the document and compare one real response to the declared schema. Required field types must agree."
  ]
 ],
 "jpa": [
  [
   "EntityManager em = factory.createEntityManager();\ntry { Course c = em.find(Course.class, 1L); } finally { em.close(); }",
   "Configure an in-memory persistence unit and read a course by its primary key using EntityManager.",
   "A known ID returns an entity. A missing ID returns null from find, so handle the missing case explicitly."
  ],
  [
   "@Entity class Course {\n  @Id @GeneratedValue Long id;\n  String title; protected Course() {}\n}",
   "Create and persist two courses with equal titles. Flush the transaction and inspect both IDs.",
   "IDs must differ even when titles match. A business uniqueness rule needs a separate constraint."
  ],
  [
   "Course c = em.find(Course.class,1L);\nem.detach(c); c.setTitle(\"Updated\");\nCourse managed = em.merge(c);",
   "Compare a detached edit with an explicit merge inside a transaction. Reload the record in a new context.",
   "Only the merged change should persist. Use the object returned from merge for later managed edits."
  ],
  [
   "@ManyToOne @JoinColumn(name=\"course_id\") Course course;\n// On Course: @OneToMany(mappedBy=\"course\")",
   "Create Course and Enrollment entities with an addEnrollment helper that sets both sides. Save and reload the association.",
   "The saved enrollment must reference the correct course ID. Editing only the inverse collection may leave it unset."
  ],
  [
   "interface Courses extends JpaRepository<Course,Long> {\n Page<Course> findByTitleContainingIgnoreCase(String text, Pageable page);\n}",
   "Build a repository test returning only SQL-related titles and sort by title followed by unique ID.",
   "Check total elements and page content separately. A narrow query should return fewer rows than findAll."
  ]
 ],
 "hibernate": [
  [
   "spring.jpa.show-sql=true\nspring.jpa.properties.hibernate.format_sql=true",
   "Run a paged repository query against a local development database. Identify the selected columns and row limit in the generated statement.",
   "Only the requested page should be returned. Avoid verbose SQL or sensitive parameter logging in production."
  ],
  [
   "@Embeddable class Address { String city; String postcode; }\n// In Student: @Embedded Address address;",
   "Embed an address in Student and store two students in different cities. Query by the nested city property.",
   "Inspect the schema for the city column on the student table. A separate address ID is unnecessary here."
  ],
  [
   "Course c = session.find(Course.class,1L);\nc.setTitle(\"Advanced SQL\");\nsession.flush();",
   "Change a managed title and inspect generated SQL. Repeat the experiment with a rollback and a fresh session.",
   "A flush may emit UPDATE, but a rollback must leave the original committed title intact."
  ],
  [
   "@OneToMany(mappedBy=\"course\", fetch=FetchType.LAZY)\nList<Enrollment> enrollments;",
   "Read a course summary inside a transaction and map only the required fields to a DTO before returning it.",
   "Reading just the title should not require loading every enrollment. Verify the query count."
  ],
  [
   "select distinct c from Course c left join fetch c.enrollments",
   "Compare the number of SQL statements for ten courses before and after the fetch join. Include one course with no enrollment.",
   "The left join should retain the empty course. Avoid paginating directly over a collection fetch join."
  ]
 ],
 "sql": [
  [
   "CREATE TABLE course(id INT PRIMARY KEY);\nCREATE TABLE seat(id INT PRIMARY KEY, course_id INT NOT NULL REFERENCES course(id));",
   "Insert a course and two valid seats. In a separate transaction try inserting a seat for a missing course.",
   "The two valid rows should remain. The unmatched foreign key must fail rather than create an orphan."
  ],
  [
   "SELECT id, score FROM marks WHERE score >= 80 ORDER BY score DESC, id;",
   "Create marks of 79, 80, 91 and NULL. Return passing rows and separately list students without a score.",
   "The passing query returns 91 then 80. The NULL record appears only in the missing-score query."
  ],
  [
   "SELECT c.id, COUNT(s.id) AS seats FROM course c\nLEFT JOIN seat s ON s.course_id=c.id GROUP BY c.id;",
   "Add three courses with zero, one and two seats. Compare INNER JOIN and LEFT JOIN results.",
   "The outer join returns all three courses with counts 0, 1 and 2. The inner join omits the first."
  ],
  [
   "SELECT course_id, COUNT(*) FROM seat\nGROUP BY course_id HAVING COUNT(*) >= 2;",
   "Report departments with at least two passing students. Use a row filter for the score and a group filter for the count.",
   "A department with three students but only one passing result must be excluded."
  ],
  [
   "BEGIN;\nUPDATE seats SET remaining=remaining-1 WHERE id=1 AND remaining>0;\nROLLBACK;",
   "Simulate reserving one seat and creating an enrollment. Roll back if the first update changes no rows.",
   "Compare availability before and after a failed booking. A successful booking must decrease the count exactly once."
  ]
 ],
 "postgres": [
  [
   "CREATE SCHEMA training;\nCREATE TABLE training.courses(id integer PRIMARY KEY, title text NOT NULL);",
   "Create public and training tables with the same name in a local practice database. Query each with a qualified name.",
   "The two tables can contain different data. Check the current search path before using unqualified names."
  ],
  [
   "CREATE TABLE events(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, starts timestamptz NOT NULL);",
   "Insert two events with explicit timezone offsets and read them back under different session timezones.",
   "The IDs must differ. The displayed time can change while the underlying instant stays the same."
  ],
  [
   "INSERT INTO events(starts) VALUES (now()) RETURNING id, starts;",
   "Create a unique enrollment key. Write an upsert using ON CONFLICT and return the final row in the same statement.",
   "Repeating the upsert should update the intended record instead of adding a duplicate."
  ],
  [
   "SELECT student, department, score,\nRANK() OVER (PARTITION BY department ORDER BY score DESC) AS pos FROM results;",
   "Rank students within two departments. Include scores of 90, 90 and 80 in the first one.",
   "The ranks should be 1, 1 and 3. The next department starts again at 1."
  ],
  [
   "EXPLAIN SELECT * FROM events WHERE starts >= now();\nCREATE INDEX events_start ON events(starts);",
   "Compare plans for a narrow time range and a broad time range before and after adding an index to a populated test table.",
   "A small table can still use a sequential scan. EXPLAIN ANALYZE actually runs the statement."
  ]
 ],
 "design": [
  [
   "from math import ceil\nvalues=sorted([40,50,80,250])\nprint(values[ceil(.95*len(values))-1])",
   "Implement a nearest-rank percentile function and compare median and p95 on synthetic response times.",
   "The example p95 is 250 ms. Declare units and reject empty samples."
  ],
  [
   "requests=864000\naverage=requests/86400\nprint(average,average*5)",
   "Estimate peak reads and writes separately for 90 percent reads. Add a 20 percent spare capacity allowance.",
   "Average demand is 10 requests per second. A fivefold peak needs 50 before spare capacity."
  ],
  [
   "from collections import Counter\nprint(Counter(x%4 for x in range(20)))",
   "Implement a shard router for customer IDs. Compare sequential IDs with a dataset dominated by one customer.",
   "Sequential IDs distribute five rows per shard. Repeated IDs reveal why balancing row counts alone is insufficient."
  ],
  [
   "cache={}\ndef get(k):\n    if k not in cache: cache[k]=load(k)\n    return cache[k]",
   "Add a time-to-live and explicit invalidation on update. Count calls to a fake load function.",
   "Two immediate reads should call load once. A read after invalidation must fetch the changed value."
  ],
  [
   "receipts={}\ndef reserve(key):\n    if key not in receipts: receipts[key]=allocate()\n    return receipts[key]",
   "Implement a single-process booking simulation. Repeat a request with the same key and return the original receipt.",
   "Two identical retries should allocate only once. Explain why production also needs a unique database constraint."
  ]
 ],
 "ai": [
  [
   "start=(0,0); goal=(2,2)\nvisited={start}\nprint(goal in visited)",
   "Represent a three-by-three grid as coordinate tuples. Generate legal neighbors without entering a blocked cell.",
   "A corner has at most two neighbors. Verify every generated coordinate is inside the board."
  ],
  [
   "def h(p,g): return abs(p[0]-g[0])+abs(p[1]-g[1])\nprint(h((1,2),(4,6)))",
   "Compute the heuristic for every cell of a small grid. Compare the start estimate to a breadth-first search distance.",
   "The example returns seven. The goal must have estimate zero, and obstacles can increase the actual path length."
  ],
  [
   "facts={\"registered\"}\nif \"registered\" in facts: facts.add(\"eligible_for_orientation\")",
   "Implement a rule engine for three related facts. Add a cycle and track whether a new fact was inserted.",
   "The engine should terminate with each derived fact present once. Missing prerequisites should prevent a conclusion."
  ],
  [
   "joint=12; evidence=20\nprint(joint/evidence if evidence else None)",
   "Count students who passed among those who attended a review session. Compare with the pass rate for the whole class.",
   "Twelve passes among twenty attendees gives 0.6. This association alone does not establish causation."
  ],
  [
   "branches=[[3,5],[2,9]]\nprint(max(min(b) for b in branches))",
   "Implement recursive minimax on a two-level game tree. Track which first move achieves the returned value.",
   "The example chooses the first branch with value three, even though the other branch contains nine."
  ]
 ],
 "ml": [
  [
   "from collections import Counter\ny=[0,0,0,1]; majority=Counter(y).most_common(1)[0][0]\nprint(sum(t==majority for t in y)/len(y))",
   "Build a majority classifier using only training labels and score it on separate test data.",
   "The example yields 75 percent on the listed labels but finds no positives. Also report minority recall."
  ],
  [
   "from sklearn.preprocessing import StandardScaler\ns=StandardScaler().fit([[1],[3]])\nprint(s.transform([[5]]))",
   "Split a numerical dataset, fit the scaler only on training features and transform validation features without refitting.",
   "The fitted mean stays two even after transforming five. The transformed test point is three in this example."
  ],
  [
   "from math import exp\ndef predict(z): return 1/(1+exp(-z))\nprint(predict(0))",
   "Compute predictions for scores -2, 0 and 2. Compare decisions at thresholds of 0.5 and 0.8.",
   "A score of zero gives 0.5. Raising the decision threshold cannot increase the number labelled positive."
  ],
  [
   "from sklearn.cluster import KMeans\nm=KMeans(n_clusters=2,random_state=7,n_init=10)\nprint(m.fit_predict([[1],[2],[9],[10]]))",
   "Cluster four points, print the two centroids and compare the total within-cluster squared error for one and two clusters.",
   "The expected centers are 1.5 and 9.5. Numeric cluster labels can swap without changing the solution."
  ],
  [
   "tp,fp,fn=8,4,2\nprint(tp/(tp+fn),tp/(tp+fp))",
   "Implement precision, recall and F1 with a documented rule for zero denominators. Try two prediction thresholds.",
   "Recall is 0.8 and precision is about 0.667. Check the denominator before interpreting a perfect result."
  ]
 ],
 "nn": [
  [
   "x=[2,3]; w=[0.5,-1]; b=1\nprint(sum(a*v for a,v in zip(x,w))+b)",
   "Write a neuron function that checks the input and weight lengths. Evaluate its output for three different biases.",
   "The example returns -1. Increasing the bias by two should increase the raw output by two."
  ],
  [
   "def relu(x): return max(0,x)\nprint([relu(x) for x in [-2,0,3]])",
   "Implement ReLU and sigmoid, then compare their outputs for inputs from -5 to 5.",
   "ReLU returns 0, 0 and 3 for the example. Sigmoid outputs remain strictly between zero and one for this range."
  ],
  [
   "import numpy as np\nx=np.ones((4,3)); w=np.ones((3,2)); b=np.zeros(2)\nprint((x@w+b).shape)",
   "Implement two dense layers with a ReLU between them. Start with three input features and end with one output per item.",
   "The example shape is (4,2). A final layer with weights of shape (2,1) should return (4,1)."
  ],
  [
   "x,w,target=2.,3.,5.\nloss=lambda z:(z*x-target)**2\nprint(2*(w*x-target)*x)",
   "Compare the analytic derivative with a centered finite difference using a small epsilon such as 0.0001.",
   "Both calculations should be close to four. An excessively small epsilon can amplify numerical roundoff."
  ],
  [
   "w=4.0\nfor _ in range(5): w-=0.1*2*w\nprint(w)",
   "Minimize the square of a scalar with learning rates 0.1, 1.0 and 1.1. Plot the loss after each update.",
   "The 0.1 run approaches zero. The 1.0 run alternates signs without improving the loss. The 1.1 run diverges."
  ]
 ],
 "dl": [
  [
   "import torch\nx=torch.zeros(8,3,32,32)\nprint(x.flatten(1).shape)",
   "Create a batch of eight RGB images. Compute channel means across the batch and spatial dimensions.",
   "Flattening after dimension zero returns eight rows of 3072 features. Channel means should have three entries."
  ],
  [
   "import torch\nx=torch.tensor(3.,requires_grad=True)\n(x*x).backward(); print(x.grad)",
   "Differentiate a cubic plus a linear term at two values. Compare against the analytic formula.",
   "The example gradient is six. Clear previous gradients or create fresh tensors before comparing independent trials."
  ],
  [
   "optimizer.zero_grad()\nloss=criterion(model(inputs),targets)\nloss.backward()\noptimizer.step()",
   "Train a small linear layer on synthetic data with a known slope. Log both training and validation losses.",
   "The training loss should trend downward. Check that validation never calls optimizer.step()."
  ],
  [
   "import torch\nd=torch.nn.Dropout(0.5); x=torch.ones(20)\nd.eval(); print(torch.equal(d(x),x))",
   "Run the same tensor through dropout in training and evaluation modes. Compare the fraction of zeros over many trials.",
   "Evaluation returns the unchanged input. Training should mask roughly half the entries over many samples."
  ],
  [
   "torch.save(model.state_dict(),\"model.pt\")\nmodel.load_state_dict(torch.load(\"model.pt\",weights_only=True))\nmodel.eval()",
   "Save your own trained model and restore the state into a new instance of the same architecture. Compare predictions.",
   "With evaluation mode and fixed inputs, predictions should agree within numerical tolerance. Use only trusted checkpoints."
  ]
 ],
 "cv": [
  [
   "import cv2\nimg=cv2.imread(\"sample.png\")\nif img is not None: print(img.shape,img[0,0])",
   "Create a small test image with one red square. Split its channels and locate the strongest red response.",
   "For a pure red pixel the third OpenCV channel is largest. Guard against an unreadable image."
  ],
  [
   "M=cv2.getPerspectiveTransform(src.astype(\"float32\"),dst.astype(\"float32\"))\nflat=cv2.warpPerspective(image,M,(600,800))",
   "Mark the four corners of a photographed sheet, map them to a rectangle and export the corrected image.",
   "The destination should have 800 rows and 600 columns. Printed lines should become approximately parallel."
  ],
  [
   "gray=cv2.cvtColor(image,cv2.COLOR_BGR2GRAY)\n_,mask=cv2.threshold(gray,127,255,cv2.THRESH_BINARY)",
   "Compare three thresholds on a grayscale document. Count foreground pixels in each mask.",
   "For this binary rule increasing the threshold cannot increase the white pixel count. Values equal to the threshold stay black."
  ],
  [
   "curves,_=cv2.findContours(mask,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)\nlargest=max(curves,key=cv2.contourArea,default=None)",
   "Draw rectangles around the largest two external contours of a synthetic mask. Handle a completely blank image.",
   "Two isolated shapes should give two external outlines. A blank image should not cause an exception."
  ],
  [
   "matches=[True,False,True,False]\nfp=sum(not matched for matched in matches)\nprint(fp)",
   "Evaluate detections on ten labelled frames. Count missed objects and unmatched predictions separately.",
   "Two predictions are false positives in the example. A frame without an object should have no positive predictions."
  ]
 ],
 "llm": [
  [
   "limit=8192; prompt=5100; reserved=1200\nprint(max(0,limit-prompt-reserved))",
   "Build a context-budget function that uses counts from a tokenizer. Reject a request when reserved space exceeds capacity.",
   "The example leaves 1892 tokens. Counting words or characters alone gives only an estimate."
  ],
  [
   "import numpy as np\ns=np.array([1.,2.,3.]); e=np.exp(s-s.max())\nprint(e/e.sum())",
   "Implement attention for one query and three keys. Use a short value vector for each key and return the weighted sum.",
   "The weights must be nonnegative and sum to one. A larger score should yield a larger weight."
  ],
  [
   "ids=[5,2,9,4]\nx,y=ids[:-1],ids[1:]\nprint(list(zip(x,y)))",
   "Create fixed-length input and target windows from a short integer sequence. Reserve a separate validation sequence.",
   "The example yields pairs (5,2), (2,9) and (9,4). No target should be copied into its own input position."
  ],
  [
   "def score(query,text):\n    return len(set(query.lower().split()) & set(text.lower().split()))",
   "Rank five course passages for a question, return the top two with their IDs and handle a zero-match query.",
   "A unique course keyword should surface its passage. Return an explicit no-match result if every score is zero."
  ],
  [
   "sources={\"p1\":\"SQL is a query language.\"}\ncited=[\"p1\",\"p9\"]\nprint([key for key in cited if key not in sources])",
   "Write a citation checker for generated study notes. Flag missing IDs and list uncited sentences for human review.",
   "The example flags p9. Manually compare each remaining claim against its cited text before treating it as supported."
  ]
 ]
};
