'use client'

import Link from "next/link";
import { use } from "react";

function Posts({posts,
}:{
  posts: Promise<{ id: string; title: string }[]>
}) {
  
  const allPosts = use(posts);

  return (
    <div>

      {allPosts.map((post) => {
        return (
          <div key={post.id} className="border">
            <Link href={`/blog/${post.id}`}>

              <h2>{post.id}</h2>
            </Link>

          </div>
        );
      })}

    </div>
  )
}

export default Posts