// Curated learning references for the built-in course catalog.
const references={
  "html": [
    [
      "MDN HTML",
      "https://developer.mozilla.org/en-US/docs/Web/HTML"
    ],
    [
      "web.dev Learn HTML",
      "https://web.dev/learn/html/"
    ]
  ],
  "css": [
    [
      "MDN CSS",
      "https://developer.mozilla.org/en-US/docs/Web/CSS"
    ],
    [
      "web.dev Learn CSS",
      "https://web.dev/learn/css/"
    ]
  ],
  "bootstrap": [
    [
      "Bootstrap documentation",
      "https://getbootstrap.com/docs/5.3/getting-started/introduction/"
    ],
    [
      "Bootstrap examples",
      "https://getbootstrap.com/docs/5.3/examples/"
    ]
  ],
  "js": [
    [
      "MDN JavaScript",
      "https://developer.mozilla.org/en-US/docs/Web/JavaScript"
    ],
    [
      "JavaScript tutorial",
      "https://javascript.info/"
    ]
  ],
  "ts": [
    [
      "TypeScript handbook",
      "https://www.typescriptlang.org/docs/handbook/intro.html"
    ],
    [
      "TypeScript playground",
      "https://www.typescriptlang.org/play"
    ]
  ],
  "react": [
    [
      "React documentation",
      "https://react.dev/learn"
    ],
    [
      "React reference",
      "https://react.dev/reference/react"
    ]
  ],
  "next": [
    [
      "Next.js documentation",
      "https://nextjs.org/docs"
    ],
    [
      "Next.js Learn",
      "https://nextjs.org/learn"
    ]
  ],
  "spring": [
    [
      "Spring Framework reference",
      "https://docs.spring.io/spring-framework/reference/"
    ],
    [
      "Spring guides",
      "https://spring.io/guides"
    ]
  ],
  "boot": [
    [
      "Spring Boot reference",
      "https://docs.spring.io/spring-boot/"
    ],
    [
      "Spring Initializr",
      "https://start.spring.io/"
    ]
  ],
  "rest": [
    [
      "MDN HTTP reference",
      "https://developer.mozilla.org/en-US/docs/Web/HTTP"
    ],
    [
      "OpenAPI specification",
      "https://spec.openapis.org/oas/latest.html"
    ]
  ],
  "jpa": [
    [
      "Spring Data JPA reference",
      "https://docs.spring.io/spring-data/jpa/reference/"
    ],
    [
      "Jakarta Persistence",
      "https://jakarta.ee/specifications/persistence/"
    ]
  ],
  "hibernate": [
    [
      "Hibernate ORM documentation",
      "https://hibernate.org/orm/documentation/"
    ],
    [
      "Hibernate user guide",
      "https://docs.jboss.org/hibernate/orm/current/userguide/html_single/Hibernate_User_Guide.html"
    ]
  ],
  "sql": [
    [
      "PostgreSQL SQL tutorial",
      "https://www.postgresql.org/docs/current/tutorial-sql.html"
    ],
    [
      "SQL practice",
      "https://www.hackerrank.com/domains/sql"
    ]
  ],
  "postgres": [
    [
      "PostgreSQL documentation",
      "https://www.postgresql.org/docs/current/"
    ],
    [
      "PostgreSQL tutorial",
      "https://www.postgresql.org/docs/current/tutorial.html"
    ]
  ],
  "design": [
    [
      "System Design Primer",
      "https://github.com/donnemartin/system-design-primer"
    ],
    [
      "Google SRE books",
      "https://sre.google/books/"
    ]
  ],
  "ai": [
    [
      "Stanford CS221",
      "https://stanford-cs221.github.io/"
    ],
    [
      "Hugging Face Learn",
      "https://huggingface.co/learn"
    ]
  ],
  "ml": [
    [
      "scikit-learn user guide",
      "https://scikit-learn.org/stable/user_guide.html"
    ],
    [
      "Google ML Crash Course",
      "https://developers.google.com/machine-learning/crash-course"
    ]
  ],
  "nn": [
    [
      "3Blue1Brown neural networks",
      "https://www.3blue1brown.com/topics/neural-networks"
    ],
    [
      "PyTorch tutorials",
      "https://pytorch.org/tutorials/"
    ]
  ],
  "dl": [
    [
      "PyTorch tutorials",
      "https://pytorch.org/tutorials/"
    ],
    [
      "Dive into Deep Learning",
      "https://d2l.ai/"
    ]
  ],
  "cv": [
    [
      "OpenCV tutorials",
      "https://docs.opencv.org/4.x/d9/df8/tutorial_root.html"
    ],
    [
      "PyTorch vision tutorials",
      "https://pytorch.org/tutorials/beginner/transfer_learning_tutorial.html"
    ]
  ],
  "llm": [
    [
      "Hugging Face LLM course",
      "https://huggingface.co/learn/llm-course/chapter1/1"
    ],
    [
      "Full Stack Deep Learning",
      "https://fullstackdeeplearning.com/"
    ]
  ]
};
export function addLearningLinks(panes,c,anchor){
 const youtube=query=>"https://www.youtube.com/results?search_query="+encodeURIComponent(query);
 const row=(pane,label,url)=>{
  const item=document.createElement("div");item.className="cr-row";
  item.append(anchor(label+" ↗",url));pane.append(item)
 };
 const intro=document.createElement("p");intro.textContent="Explore more lessons on YouTube. Search results open in a new tab.";
 panes.Videos.append(intro);
 row(panes.Videos,c.title+" video courses",youtube(c.title+" full course"));
 for(const unit of (c.units||[]).slice(0,5))row(panes.Videos,unit,youtube(c.title+" "+unit+" tutorial"));
 const heading=document.createElement("h4");heading.textContent="Learning websites";panes.Links.append(heading);
 const note=document.createElement("p");note.textContent="Documentation, tutorials and practice resources for this course.";panes.Links.append(note);
 for(const [label,url] of references[c.id]||[])row(panes.Links,label,url);
 if(!references[c.id])row(panes.Links,"Search for "+c.title+" learning resources","https://www.google.com/search?q="+encodeURIComponent(c.title+" official documentation tutorial"));
}
