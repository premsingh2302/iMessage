import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import { UploadChatMedia, hasImageKitConfig } from "../lib/imagekit.js";
import { getReceiverSocketId } from "../lib/socket.js";

export async function getUsersForSidebar(req, res) {
    try {
        const loggedInUserId = req.user._id; // Get the logged-in user's ID from the request object
        const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } }).select('-clerkId'); // Exclude the logged-in user from the results
        res.status(200).json(filteredUsers);


        const users = await User.find({}, 'name email'); // Fetch only name and email fields
        res.status(200).json(users);
    } catch (error) {
        console.error("Error fetching users for sidebar:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
}   

export async function getConversationsForSidebar(req, res) {
    try {
        const loggedInUserId = req.user._id; // Get the logged-in user's ID from the request object
        const conversations = await Message.aggregate([
            { $match: { $or: [{ sender: loggedInUserId }, { receiver: loggedInUserId }] } },
            { $group: { _id: { $cond: [{ $eq: ["$sender", loggedInUserId] }, "$receiver", "$sender"] }, lastMessageAt: { $max: "$createdAt" } } },
            { $sort: { lastMessageAt: -1 } },
            { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
            { $replaceRoot: { newRoot: { $first: "$user" } } },
            { $project: {clerkId: 0}},
        ]);

        res.status(200).json(conversations);
    } catch (error) {
        console.error("Error fetching conversations for sidebar:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
}

export async function getMessages(req, res) {
    try {
        const { id: userToChatId } = req.params; // Get the ID of the user to chat with from the request parameters
        const myId = req.user._id; // Get the logged-in user's ID from the request object

        // Fetch messages between the logged-in user and the other user, sorted by creation date
        const messages = await Message.find({
            $or: [
                { sender: myId, receiver: userToChatId },
                { sender: userToChatId, receiver: myId }
            ]
        }).sort({ createdAt: 1 });

        res.status(200).json(messages);
    } catch (error) {
        console.error("Error fetching messages:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
}

export async function sendMessages(req, res) {
    try {
        const { id: receiverId } = req.params; // Get the ID of the user to send the message to from the request parameters
        const { text } = req.body; // Get the message content from the request body
        const senderId = req.user._id; // Get the logged-in user's ID from the request object
        let imageUrl;
        let videoUrl;

        if(req.file) {
            if(!hasImageKitConfig()) {
                return res.status(500).json({ error: "ImageKit configuration is missing" });
            }

        const url = await uploadToImageKit(req.file);
        if(req.file.mimetype.startsWith("image/")) imageUrl = url;
        else videoUrl = url;
        }

        // Create a new message document and save it to the database
        const newMessage = new Message({
            senderId,
            receiverId,
            text,
            imageUrl,
            videoUrl,
        });

        await newMessage.save();

        const receiverSocketId = getReceiverSocketId(receiverId);
        //only send the message in realtime if user is online and has a socket connection
        if (receiverSocketId) {
            // Emit the new message to the receiver's socket
            io.to(receiverSocketId).emit("newMessage", newMessage);
        }
        //implement real-time message sending using WebSocket or any other real-time communication method here if needed i.e socket.io, Pusher, etc.

        res.status(201).json(newMessage);
    } catch (error) {
        console.error("Error sending message:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
}