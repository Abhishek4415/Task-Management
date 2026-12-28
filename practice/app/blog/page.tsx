// const blog = () => {
//  return (
//     <div>
//         welcome to nextjs blog
//     </div>
//  )
// }
// export default blog;

import { Suspense } from "react";
import Posts from "../components/posts";

export default async function blog() {
    "use cache"
    const promise = fetch("https://jsonplaceholder.typicode.com/posts").then((res)=>res.json());
    return (
        <div>
            welcome to the blog page
            <Suspense fallback={<div>Loading...</div>}>
                <Posts posts={promise} />
            </Suspense>
        </div>
    )
}