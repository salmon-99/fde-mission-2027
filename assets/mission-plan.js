// Shared portfolio plan for the student dashboard, courses and roadmaps.
export const portfolioPlan=[{"key":"portfolio-java-shop-2027","title":"Java E-commerce Full Stack","description":"Build a Spring Boot and React store with products, cart and checkout.","match":"java|spring|react|sql|full.stack","steps":["Define product, cart and order requirements","Design SQL entities and Spring Boot APIs","Build React catalog and cart","Add authentication and checkout simulation","Test APIs and deploy a demo","Document architecture and rehearse the demo"]},{"key":"portfolio-java-placement-2027","title":"Java Placement Management Portal","description":"Build a student and admin portal for courses, roadmaps and applications.","match":"java|spring|react|sql|full.stack","steps":["Define student and admin workflows","Design profiles, courses and applications schema","Build Spring Boot APIs and role checks","Create React dashboards and progress views","Test permissions and end-to-end flows","Deploy, document and present the portal"]},{"key":"portfolio-nlp-sentiment-2027","title":"NLP Sentiment Analysis","description":"Build and evaluate a text sentiment classifier with a small demo API.","match":"nlp|natural language|python|artificial intelligence|machine learning|deep learning","steps":["Choose a labeled sentiment dataset","Clean and tokenize text; split the dataset","Train a TF-IDF baseline classifier","Evaluate precision, recall and F1","Expose predictions in a demo interface","Document errors, limitations and results"]},{"key":"portfolio-vision-2027","title":"Computer Vision Image Classifier","description":"Train and evaluate an image classifier with a simple upload demo.","match":"computer vision|image|deep learning|neural|machine learning|python","steps":["Choose image classes and collect labeled examples","Split data and prepare image transforms","Train a baseline CNN","Evaluate held-out accuracy and class errors","Build an image prediction demo","Document limitations and present results"]}];
export function projectTemplates(){
 return portfolioPlan.map(p=>({client_key:p.key,title:p.title,description:p.description,
 stages:p.steps.map((label,i)=>({label,description:"Milestone "+(i+1)+" of "+p.steps.length,page:i===5?"Interview prep":"Courses"}))}))
}
export function courseProjects(root,course){
 const title=String(course.title||"");
 const matched=portfolioPlan.filter(p=>new RegExp(p.match,"i").test(title));
 if(!matched.length)return;
 const section=document.createElement("section");section.className="card portfolio-course-plan";
 const heading=document.createElement("h3");heading.textContent="Apply this course to your portfolio";section.append(heading);
 for(const p of matched){
  const details=document.createElement("details"),summary=document.createElement("summary"),list=document.createElement("ol");
  summary.textContent=p.title;details.append(summary);
  for(const step of p.steps){const li=document.createElement("li");li.textContent=step;list.append(li)}
  details.append(list);section.append(details)
 }
 root.prepend(section)
}
