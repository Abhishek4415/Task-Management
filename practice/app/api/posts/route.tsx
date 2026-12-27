export async function GET(request: Request) {
    return Response.json({
        name: "abhishek",
        age: 22
    })
}


export async function POST(req: Request) {
    const { p } = await req.json();
    return Response.json({
        message: p
    })
}