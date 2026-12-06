import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
dotenv.config();
const app=express();
app.use(cors({origin:(process.env.CLIENT_ORIGIN||"http://localhost:5173").split(",")}));
app.use(express.json());
const seed=[
{name:"The Sculpted Blazer",category:"Outerwear",price:8990,color:"Cocoa",sizes:["XS","S","M","L"],image:"https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=1000",description:"A considered silhouette, cut for modern movement.",featured:true},
{name:"The Column Dress",category:"Dresses",price:7490,color:"Oxblood",sizes:["XS","S","M","L"],image:"https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=1000",description:"A fluid line with a quietly confident finish.",featured:true},
{name:"Soft Structure Shirt",category:"Tops",price:4290,color:"Ivory",sizes:["XS","S","M","L","XL"],image:"https://images.unsplash.com/photo-1598554747436-c9293d6a588f?w=1000",description:"An everyday essential, elevated through detail.",featured:true},
{name:"The Wide-Leg Trouser",category:"Trousers",price:5990,color:"Stone",sizes:["XS","S","M","L"],image:"https://images.unsplash.com/photo-1506629905607-d9a9d2f2d9f1?w=1000",description:"Relaxed tailoring with a precise, clean drape."}
];
const productSchema=new mongoose.Schema({name:String,category:String,price:Number,color:String,sizes:[String],image:String,description:String,featured:Boolean,active:{type:Boolean,default:true}},{timestamps:true});
const userSchema=new mongoose.Schema({name:String,email:{type:String,unique:true},password:String,role:{type:String,default:"customer"}},{timestamps:true});
const orderSchema=new mongoose.Schema({user:{type:mongoose.Schema.Types.ObjectId,ref:"User"},items:Array,total:Number,address:Object,status:{type:String,default:"Pending"},paymentStatus:{type:String,default:"Demo"}},{timestamps:true});
let Product,User,Order,memProducts=[...seed],memUsers=[],memOrders=[];
if(process.env.MONGODB_URI){await mongoose.connect(process.env.MONGODB_URI);Product=mongoose.model("Product",productSchema);User=mongoose.model("User",userSchema);Order=mongoose.model("Order",orderSchema);if(!await Product.countDocuments())await Product.insertMany(seed);console.log("MongoDB connected");}else console.warn("MONGODB_URI missing: demo memory mode");
const products=()=>Product?Product.find({active:true}).lean():memProducts.filter(x=>x.active!==false);
const auth=async(req,res,next)=>{try{const t=(req.headers.authorization||"").replace("Bearer ","");const d=jwt.verify(t,process.env.JWT_SECRET);req.user=Product?await User.findById(d.id):memUsers.find(x=>x._id===d.id);if(!req.user)return res.status(401).json({message:"Account not found"});next();}catch{return res.status(401).json({message:"Please sign in"});}};
const isAdmin=(req,res,next)=>req.user?.role==="admin"?next():res.status(403).json({message:"Admin access required"});
app.get("/api/health",(_,res)=>res.json({ok:true,database:mongoose.connection.readyState===1?"connected":"demo"}));
app.get("/api/products",async(_,res)=>res.json(await products()));
app.post("/api/auth/register",async(req,res)=>{try{const{name,email,password}=req.body;if(!name||!email||!password||password.length<8)return res.status(400).json({message:"Name, email and password (8+ characters) required"});const old=Product?await User.findOne({email}):memUsers.find(x=>x.email===email);if(old)return res.status(409).json({message:"Email already registered"});const u={name,email,password:await bcrypt.hash(password,10),role:"customer"};if(Product){const doc=await User.create(u);u._id=doc._id;}else{u._id=String(Date.now());memUsers.push(u);}const token=jwt.sign({id:String(u._id)},process.env.JWT_SECRET,{expiresIn:"7d"});res.status(201).json({token,user:{name,email,role:u.role}});}catch{res.status(500).json({message:"Registration failed"});}});
app.post("/api/auth/login",async(req,res)=>{const{email,password}=req.body;const u=Product?await User.findOne({email}):memUsers.find(x=>x.email===email);if(!u||!await bcrypt.compare(password||"",u.password))return res.status(401).json({message:"Invalid email or password"});const token=jwt.sign({id:String(u._id)},process.env.JWT_SECRET,{expiresIn:"7d"});res.json({token,user:{name:u.name,email:u.email,role:u.role}});});
app.get("/api/orders/mine",auth,async(req,res)=>res.json(Product?await Order.find({user:req.user._id}).sort({createdAt:-1}).lean():memOrders.filter(o=>o.user===req.user._id)));
app.post("/api/orders",auth,async(req,res)=>{const{items,total,address}=req.body;if(!Array.isArray(items)||!items.length||!address?.line1)return res.status(400).json({message:"Cart and delivery address required"});const order={user:req.user._id,items,total,address,status:"Pending",paymentStatus:"Demo"};const saved=Order?await Order.create(order):(memOrders.push({...order,_id:String(Date.now())}),memOrders.at(-1));res.status(201).json({order:saved,message:"Demo order saved; no payment collected"});});
app.post("/api/products",auth,isAdmin,async(req,res)=>{const p=Product?await Product.create(req.body):(memProducts.push(req.body),memProducts.at(-1));res.status(201).json(p);});
app.delete("/api/products/:id",auth,isAdmin,async(req,res)=>{if(Product)await Product.findByIdAndUpdate(req.params.id,{active:false});else memProducts=memProducts.filter(p=>p._id!==req.params.id);res.json({ok:true});});
app.listen(process.env.PORT||5000,()=>console.log("ZYVERA API listening"));
