const express = require('express')
const cors = require('cors')
const app = express();
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config()

// middleware
app.use(cors());
app.use(express.json());



const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.ktid6hh.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: false,
        deprecationErrors: true,
    }
});

app.get('/', (req, res) => {
    res.send('Career Code is Cooking')
})

async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        await client.connect();

        const blogsCollection = client.db('blogWeb').collection('blogs')
        const wishListCollection = client.db('blogWeb').collection('wishlist')
        const commentCollection = client.db('blogWeb').collection('comments')

        app.get('/blogs', async (req, res) => {
            const cursor = blogsCollection.find()
            const result = await cursor.toArray()

            res.send(result)
        })

        app.get('/wishlist', async (req, res) => {
            const cursor = wishListCollection.find()
            const result = await cursor.toArray()

            res.send(result)
        })

        app.get('/wishlist/:email', async (req, res) => {
            const userEmail = req.params.email
            const query = {
                email: userEmail
            }

            const result = await wishListCollection.find(query).toArray()
            res.send(result)
        })

        app.get('/blogs/:id', async (req, res) => {
            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const result = await blogsCollection.findOne(query)

            res.send(result)
        })

        app.get('/comments', async (req, res) => {
            const cursor = commentCollection.find()
            const result = await cursor.toArray()

            res.send(result)
        })


        app.get('/comments/:id', async (req, res) => {
            const id = req.params.id
            const query = {
                blogId: id
            }
            const result = await commentCollection.find(query).toArray()
            res.send(result)
        })

        app.get('/featured-blogs', async (req, res) => {
            try {
                const topBlogs = await blogsCollection.aggregate([
                    {
                        $addFields: {
                            wordCount: { $size: { $split: ["$content", " "] } }
                        }
                    },
                    { $sort: { wordCount: -1 } },
                    { $limit: 10 },
                    { $project: { _id: 1, title: 1, category: 1, content: 1, email: 1, image: 1, summary: 1, wordCount: 1 } }
                ]).toArray();

                res.status(200).send(topBlogs);
            } catch (error) {
                console.error("Error fetching featured blogs:", error);
                res.status(500).send({ message: "Internal Server Error" });
            }
        });

        app.get('/blogs/sorted/:category', async (req, res) => {
            const categoryName = req.params.category
            // regex for capitalization issue
            const sortedBlogs = await blogsCollection.find({ category: { $regex: new RegExp(`^${categoryName}$`, 'i') } }).toArray()

            res.send(sortedBlogs)
        })


        // await blogsCollection.createIndex({ title: "text", content: "text" });
        // app.get('/blogs/search', async (req, res) => {
        //     try {
        //         const searchQuery = req.query.queryItem;

        //         if (!searchQuery) {
        //             return res.status(400).send({ message: "Search query is required" });
        //         }

        //         const result = await blogsCollection.find({
        //             $text: { $search: searchQuery }
        //         }).toArray();

        //         res.status(200).send(result);
        //     } catch (error) {
        //         console.error("Error searching blogs:", error);
        //         res.status(500).send({ message: "Internal Server Error" });
        //     }
        // });




        app.post('/blogs', async (req, res) => {
            const blog = req.body
            const result = await blogsCollection.insertOne(blog)

            res.send(result)
        })

        app.post('/wishlist', async (req, res) => {
            const specificBlog = req.body
            const result = await wishListCollection.insertOne(specificBlog)

            res.send(result)
        })

        app.post('/comments', async (req, res) => {
            const comment = req.body
            const result = await commentCollection.insertOne(comment)

            res.send(result)
        })

        app.patch('/blogs/:id', async (req, res) => {
            const id = req.params.id
            const filter = { _id: new ObjectId(id) }
            const updatedData = req.body

            const result = await blogsCollection.updateOne(filter, { $set: updatedData })
            res.send(result)
        })

        app.delete('/wishlist/:id', async (req, res) => {
            const blogId = req.params.id;
            const query = { _id: (blogId) };
            const result = await wishListCollection.deleteOne(query);
            res.send(result);
        });



        app.get('/related/:category', async (req, res) => {
            try {
                const categoryName = req.params.category;

                // Match blogs case-insensitively
                const relatedBlogs = await blogsCollection
                    .find({ category: { $regex: new RegExp(`^${categoryName}$`, 'i') } })
                    .project({
                        _id: 1,
                        title: 1,
                        image: 1,
                        category: 1,
                        content: 1,
                        summary: 1,
                        email: 1
                    })
                    .toArray();

                res.status(200).send(relatedBlogs);
            } catch (error) {
                console.error("Error fetching related blogs:", error);
                res.status(500).send({ message: "Failed to fetch related blogs" });
            }
        });

        // app.delete('/wishlist/:id', async (req, res) => {
        //     try {
        //         const blogId = req.params.id;
        //         console.log(blogId)
        //         if (!ObjectId.isValid(blogId)) {
        //             return res.status(400).send("Invalid ID format")
        //         }
        //         // const query = { _id: new ObjectId(blogId) }
        //         const query = { _id: (blogId) }
        //         const result = await wishListCollection.deleteOne(query) // Fixed syntax
        //         res.send(result)
        //     } catch (error) {
        //         console.error(error);
        //         res.status(500).send("Server error")
        //     }
        // })

        // Send a ping to confirm a successful connection
        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");

        app.listen(port, () => {
            console.log(`Career Code server is running on port ${port}`)

        })
    }
    catch (error) {
        console.error("Failed to connect to MongoDB:", error);
    }
}
run().catch(console.dir);





