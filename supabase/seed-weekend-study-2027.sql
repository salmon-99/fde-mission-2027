-- Weekend study timetable through May 2027. Preserve existing entries.
with days as (
 select d::date as day,extract(isodow from d)::int as weekday
 from generate_series(date '2027-01-01',date '2027-05-31',interval '1 day') d
 where extract(isodow from d) in (6,7)
), blocks as (
 select day,weekday,b.* from days cross join (values
 (time '09:00',time '10:00','Java Full Stack','Java Full Stack'),
 (time '10:15',time '11:15','Artificial Intelligence','Artificial Intelligence'),
 (time '11:30',time '12:30','Machine Learning','Machine Learning'),
 (time '16:00',time '17:00','Java Practice','Java Practice'),
 (time '17:15',time '18:15','DSA Practice','DSA Practice')
 ) b(starts,ends,subject,source_subject)
)
insert into public.fde_timetable_classes(class_date,start_time,end_time,subject,content)
select b.day,b.starts,b.ends,b.subject,
 case when b.weekday=6 then 'Weekend hands-on practice. ' else 'Weekend revision and self-test. ' end
 || coalesce(t.content,'Review fundamentals and complete a practice exercise.')
from blocks b
left join lateral (
 select c.content from public.fde_timetable_classes c
 where c.active and c.subject=b.source_subject and c.class_date < b.day
 and c.class_date >= b.day - 7
 order by c.class_date desc limit 1
) t on true
where not exists (
 select 1 from public.fde_timetable_classes c where c.active and c.class_date=b.day
 and c.start_time<b.ends and c.end_time>b.starts
);