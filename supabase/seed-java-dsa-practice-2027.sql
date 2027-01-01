-- Weekday Java and DSA practice, January–May 2027. Preserve existing classes.
with topics as (select array['Syntax, variables and operators','Conditions and loops','Methods and arrays','Strings and StringBuilder','Classes and objects','Encapsulation and constructors','Inheritance and polymorphism','Interfaces and abstract classes','Exceptions and debugging','Collections and generics','ArrayList and LinkedList','HashMap and HashSet','Streams and lambdas','File I/O','JDBC and SQL','JUnit testing','Spring dependency injection','Spring Boot REST APIs','Spring Data JPA','Validation and security','Full stack integration','Capstone review'] as j, array['Complexity and Big O','Arrays and traversal','Two pointers','Sliding window','Strings and frequency maps','Hashing','Stacks','Queues and deques','Linked lists','Binary search','Sorting','Recursion','Backtracking','Binary trees','Binary search trees','Heaps','Graphs and BFS','Graphs and DFS','Greedy algorithms','Dynamic programming basics','DP patterns','Timed mock interview'] as d),
dates as (
 select x::date as day, least(22,1+(x::date-date '2027-01-01')/7) as w
 from generate_series(date '2027-01-01',date '2027-05-31',interval '1 day') x
 where extract(isodow from x) between 1 and 5
), blocks as (
 select day,b.* from dates cross join topics cross join lateral (values
 (time '16:00',time '17:00','Java Practice',j[w]),
 (time '17:15',time '18:15','DSA Practice',d[w])
 ) b(starts,ends,subject,topic)
)
insert into public.fde_timetable_classes(class_date,start_time,end_time,subject,content)
select day,starts,ends,subject,topic || ' — ' ||
 case extract(isodow from day)::int when 1 then 'Review concepts and write examples.'
 when 2 then 'Solve beginner exercises.' when 3 then 'Solve intermediate exercises.'
 when 4 then 'Implement a timed problem and review mistakes.'
 else 'Revise and solve a weekly test.' end
from blocks b where not exists (
 select 1 from public.fde_timetable_classes c where c.active and c.class_date=b.day
 and c.start_time < b.ends and c.end_time > b.starts
);