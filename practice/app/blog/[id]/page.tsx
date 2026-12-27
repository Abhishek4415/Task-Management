const siteBlog = async ({params,
}:{
    params : Promise <{ id: string }>;
}) => {
const {id} = await params;

const response = await fetch(`https://jsonplaceholder.typicode.com/posts/${id}`)
const post = await response.json()

    return (
        <div>
            <h1>Blog Id:{id}</h1>
            <h2>Titel :{post.title}</h2>
            <h2>Body:{post.body}</h2>
        </div>
    )
}

export default siteBlog;