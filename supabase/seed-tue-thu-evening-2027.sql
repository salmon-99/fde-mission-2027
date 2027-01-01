-- Additional Tuesday–Thursday evening study blocks, Jan–May 2027.
with days as (
 select d::date as day from generate_series(date '2027-01-01',date '2027-05-31',interval '1 day') d
 where extract(isodow from d) in (2,3,4)
), blocks as (
 select day,b.* from days cross join (values
 (time '18:30',time '19:30','Java Full Stack Project','Implement a Spring Boot or React feature and test it.'),
 (time '19:30',time '20:30','DSA Problem Solving','Solve timed problems and review complexity.'),
 (time '20:30',time '21:00','Dinner Break','Rest and have dinner.'),
 (time '21:00',time '22:00','AI Practice','Work through an AI concept and a practical example.'),
 (time '22:00',time '23:00','ML Practice','Train or evaluate a model and record results.'),
 (time '23:00',time '23:59','Revision and Planning','Review mistakes, write notes and plan the next session.')
 ) b(starts,ends,subject,content)
)
insert into public.fde_timetable_classes(class_date,start_time,end_time,subject,content)
select day,starts,ends,subject,content from blocks b where not exists (
 select 1 from public.fde_timetable_classes c where c.active and c.class_date=b.day
 and c.start_time<b.ends and c.end_time>b.starts
);