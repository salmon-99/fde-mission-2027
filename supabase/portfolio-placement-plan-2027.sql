-- Enrich the existing timetable with four portfolio projects and placement practice.
with phases as (
 select * from jsonb_to_recordset($phases$[{"w":1,"j1":"Set up Spring Boot and Git","j2":"Define placement portal requirements","nlp":"Clean text and create dataset","cv":"Collect labeled images"},{"w":2,"j1":"Design product database and entities","j2":"Design student and recruiter schema","nlp":"Tokenize and normalize text","cv":"Resize and split image data"},{"w":3,"j1":"Build product REST endpoints","j2":"Build student profile APIs","nlp":"Explore labels and class balance","cv":"Inspect image labels and augmentations"},{"w":4,"j1":"Add cart and inventory APIs","j2":"Build course and roadmap APIs","nlp":"Create TF-IDF features","cv":"Build a baseline image classifier"},{"w":5,"j1":"Add authentication and roles","j2":"Implement student and admin login","nlp":"Train a sentiment baseline","cv":"Train a small CNN"},{"w":6,"j1":"Build React product catalog","j2":"Build student dashboard UI","nlp":"Evaluate precision and recall","cv":"Evaluate validation accuracy"},{"w":7,"j1":"Connect cart to frontend","j2":"Connect course progress UI","nlp":"Improve text features","cv":"Tune image augmentation"},{"w":8,"j1":"Implement checkout simulation","j2":"Build placement application APIs","nlp":"Compare text classifiers","cv":"Compare CNN architectures"},{"w":9,"j1":"Add order history and tests","j2":"Build admin course management","nlp":"Handle class imbalance","cv":"Inspect misclassified images"},{"w":10,"j1":"Validate API errors and security","j2":"Add role-based access tests","nlp":"Tune model hyperparameters","cv":"Tune training hyperparameters"},{"w":11,"j1":"Deploy project 1 to a test environment","j2":"Build placement analytics","nlp":"Save the text model pipeline","cv":"Save the image model"},{"w":12,"j1":"Document and demo project 1","j2":"Add interview scheduling","nlp":"Create a prediction API","cv":"Create an image prediction API"},{"w":13,"j1":"Review project 1 bugs","j2":"Integrate interview UI","nlp":"Build a text demo interface","cv":"Build an image upload interface"},{"w":14,"j1":"Improve project 1 performance","j2":"Test student enrollment flows","nlp":"Test text input edge cases","cv":"Test image input edge cases"},{"w":15,"j1":"Refactor shared Java components","j2":"Implement resume metadata management","nlp":"Measure inference latency","cv":"Measure image inference latency"},{"w":16,"j1":"Add integration tests to project 1","j2":"Add audit and activity views","nlp":"Evaluate on held-out text","cv":"Evaluate on held-out images"},{"w":17,"j1":"Review deployment configuration","j2":"Test admin permissions","nlp":"Document model limitations","cv":"Document model limitations"},{"w":18,"j1":"Polish project 1 accessibility","j2":"Deploy project 2 to a test environment","nlp":"Improve text error handling","cv":"Improve image error handling"},{"w":19,"j1":"Prepare project 1 architecture diagram","j2":"Document project 2 APIs","nlp":"Write NLP experiment report","cv":"Write vision experiment report"},{"w":20,"j1":"Run project 1 mock demo","j2":"Run project 2 end-to-end tests","nlp":"Prepare NLP project presentation","cv":"Prepare vision project presentation"},{"w":21,"j1":"Fix issues from project demos","j2":"Fix project 2 review findings","nlp":"Review NLP interview questions","cv":"Review vision interview questions"},{"w":22,"j1":"Finalize project 1 portfolio entry","j2":"Finalize project 2 portfolio entry","nlp":"Publish NLP project documentation","cv":"Publish vision project documentation"}]$phases$::jsonb)
 as p(w int,j1 text,j2 text,nlp text,cv text)
), plans as (
 select c.id,c.subject,c.content,p.*,extract(isodow from c.class_date)::int as dow
 from public.fde_timetable_classes c join phases p
 on p.w=least(22,1+(c.class_date-date '2027-01-01')/7)
 where c.active and c.class_date between date '2027-01-01' and date '2027-05-31'
 and (
 (c.subject in ('Java Full Stack','Artificial Intelligence','Machine Learning') and
  (c.content like '% — Learn concepts and take notes.' or c.content like '%Weekend hands-on practice.%' or c.content like '%Weekend revision and self-test.%'))
 or (c.subject in ('Java Practice','DSA Practice') and c.content like '% — %')
 or (c.subject='Java Full Stack Project' and c.content='Implement a Spring Boot or React feature and test it.')
 or (c.subject='DSA Problem Solving' and c.content='Solve timed problems and review complexity.')
 or (c.subject='AI Practice' and c.content='Work through an AI concept and a practical example.')
 or (c.subject='ML Practice' and c.content='Train or evaluate a model and record results.')
 )
)
update public.fde_timetable_classes c set content=case p.subject
 when 'Java Full Stack' then p.content || ' | Project 1: Java e-commerce — ' || p.j1 || '. Project 2: Java placement portal — ' || p.j2 || '.'
 when 'Artificial Intelligence' then p.content || ' | NLP sentiment classifier — ' || p.nlp || '.'
 when 'Machine Learning' then p.content || ' | Computer vision image classifier — ' || p.cv || '.'
 when 'Java Full Stack Project' then case when p.dow=2 then 'Project 1: Java e-commerce — '||p.j1 when p.dow=3 then 'Project 2: Java placement portal — '||p.j2 else 'Review both Java projects — '||p.j1||'; '||p.j2 end
 when 'AI Practice' then 'NLP project: sentiment classifier — '||p.nlp||'. Record results and errors.'
 when 'ML Practice' then 'Computer vision project: image classifier — '||p.cv||'. Record metrics and errors.'
 when 'Java Practice' then p.content || ' Write and test two Java examples.'
 when 'DSA Practice' then p.content || ' Solve two problems and explain time and space complexity.'
 when 'DSA Problem Solving' then 'Solve two timed DSA problems. Review approaches, edge cases and complexity.'
 else c.content end,updated_at=now()
from plans p where c.id=p.id;

-- Split the existing late revision block on Tuesday–Thursday.
update public.fde_timetable_classes set subject='Aptitude Practice',end_time=time '23:20',
 content='Solve quantitative or logical reasoning questions. Review mistakes.',updated_at=now()
where active and class_date between date '2027-01-01' and date '2027-05-31'
and extract(isodow from class_date) in (2,3,4) and subject='Revision and Planning'
and start_time=time '23:00' and end_time=time '23:59' and content='Review mistakes, write notes and plan the next session.';

with days as (
 select d::date as day,extract(isodow from d)::int as dow
 from generate_series(date '2027-01-01',date '2027-05-31',interval '1 day') d
), blocks as (
 select day,b.* from days cross join (values
 (time '18:30',time '19:00','Aptitude Practice','Practice arithmetic, logical reasoning and timed questions.',false),
 (time '19:00',time '19:30','Interview Practice','Answer technical and HR questions aloud. Review your answers.',false),
 (time '19:30',time '20:00','Communication Practice','Explain a project clearly. Practice a concise STAR response.',false),
 (time '23:20',time '23:40','Interview Practice','Answer technical and HR questions aloud. Review your answers.',true),
 (time '23:40',time '23:59','Communication Practice','Explain a project clearly. Review notes and plan tomorrow.',true),
 (time '23:00',time '23:20','Aptitude Practice','Solve quantitative or logical reasoning questions. Review mistakes.',true)
 ) b(starts,ends,subject,content,late)
 where (dow in (2,3,4))=b.late
)
insert into public.fde_timetable_classes(class_date,start_time,end_time,subject,content)
select day,starts,ends,subject,content from blocks b where not exists (
 select 1 from public.fde_timetable_classes c where c.active and c.class_date=b.day
 and c.start_time<b.ends and c.end_time>b.starts
);