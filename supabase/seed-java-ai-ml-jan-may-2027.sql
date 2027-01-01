-- Editable study timetable, weekdays 1 January–31 May 2027.
-- Existing overlapping classes are preserved. Re-running does not duplicate blocks.
with topics as (
 select array['Java syntax, variables and control flow','OOP, classes and objects','Inheritance, interfaces and polymorphism','Collections and generics','Exceptions and streams','JDBC and SQL','Spring and dependency injection','Spring Boot REST APIs','Spring Data JPA and Hibernate','Validation and exception handling','Spring Security fundamentals','JWT authentication and authorization','HTML, CSS and responsive UI','JavaScript and asynchronous requests','React components and props','React state and hooks','React routing and forms','Connect React to Spring Boot','Full stack project development','JUnit and integration testing','Docker and deployment basics','Full stack capstone review and interview practice'] as java_topics,
        array['Introduction to AI and intelligent agents','Search algorithms and problem solving','Knowledge representation','Logic and reasoning','Probability and uncertainty','AI problem formulation','Heuristic search and A*','Introduction to natural language processing','Text preprocessing','Text classification','Computer vision fundamentals','Image preprocessing','Neural networks fundamentals','Backpropagation concepts','Deep learning architectures','Transformers overview','Responsible AI and bias','AI project design','Build an AI prototype','Evaluate AI project results','AI project documentation','AI capstone presentation'] as ai_topics,
        array['Python and NumPy foundations','Pandas and data cleaning','Exploratory data analysis','Statistics for machine learning','Linear regression','Logistic regression','Decision trees','Random forests','Support vector machines','K-nearest neighbors','Clustering with K-means','Principal component analysis','Feature engineering','Model evaluation metrics','Cross-validation','Hyperparameter tuning','Regularization and overfitting','ML model pipelines','Model deployment basics','Monitor model performance','End-to-end ML project','ML capstone review'] as ml_topics
), dates as (
 select d::date as day, 1+((d::date-date '2027-01-01')/7) as week_no
 from generate_series(date '2027-01-01',date '2027-05-31',interval '1 day') d
 where extract(isodow from d) between 1 and 5
), blocks as (
 select day,week_no,b.start_at,b.end_at,b.subject,b.topic
 from dates cross join topics cross join lateral (values
 (time '09:00',time '10:00','Java Full Stack',java_topics[least(week_no,22)]),
 (time '10:15',time '11:15','Artificial Intelligence',ai_topics[least(week_no,22)]),
 (time '11:30',time '12:30','Machine Learning',ml_topics[least(week_no,22)])
 ) b(start_at,end_at,subject,topic)
)
insert into public.fde_timetable_classes(class_date,start_time,end_time,subject,content)
select day,start_at,end_at,subject,topic || ' — ' ||
 case extract(isodow from day)::int
 when 1 then 'Learn concepts and take notes.'
 when 2 then 'Work through examples.'
 when 3 then 'Complete hands-on exercises.'
 when 4 then 'Build a small project or experiment.'
 else 'Review, test and revise.' end
from blocks b
where not exists (
 select 1 from public.fde_timetable_classes c
 where c.active and c.class_date=b.day and c.start_time < b.end_at and c.end_time > b.start_at
);