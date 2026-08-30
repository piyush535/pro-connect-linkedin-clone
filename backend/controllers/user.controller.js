import fs from 'fs';
import path from 'path';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import PDFDocument from 'pdfkit';
import User from '../models/user.model.js';
import Profile from '../models/profile.model.js';
import ConnectionRequest from '../models/connections.model.js';

export const converUserDataTOPDF = async (userData) => {
    return new Promise((resolve, reject) => {
        try {
            const uploadsDir = path.join(process.cwd(), "uploads");
            if (!fs.existsSync(uploadsDir)) {
                fs.mkdirSync(uploadsDir, { recursive: true });
            }

            const doc = new PDFDocument({ margin: 50, size: 'A4' });
            const outputPath = crypto.randomBytes(32).toString("hex") + ".pdf";
            const fullPath = path.join(uploadsDir, outputPath);
            const stream = fs.createWriteStream(fullPath);

            doc.pipe(stream);

            const user = userData?.userId || {};
            const profilePicFilename = user.profilePicture;
            const profilePicPath = profilePicFilename ? path.join(uploadsDir, profilePicFilename) : null;

            let hasPhoto = false;
            if (profilePicPath && fs.existsSync(profilePicPath)) {
                try {
                    doc.image(profilePicPath, 50, 45, { fit: [75, 75], align: 'center', valign: 'center' });
                    hasPhoto = true;
                } catch (e) {
                    console.error("PDF image embed failed:", e);
                }
            }

            const textStartX = hasPhoto ? 140 : 50;
            doc.y = 45;

            // Name
            doc.fontSize(22).fillColor('#0077b5').text(user.name || "Professional", textStartX, doc.y);

            // Headline / Current Post
            const headline = userData.currentPost || userData.currentPosition || "Professional";
            doc.fontSize(12).fillColor('#333333').text(headline, textStartX);

            // Contact Info
            const email = user.email ? `Email: ${user.email}` : "";
            const username = user.username ? `@${user.username}` : "";
            const contactLine = [username, email].filter(Boolean).join("  |  ");
            if (contactLine) {
                doc.fontSize(10).fillColor('#666666').text(contactLine, textStartX);
            }

            doc.moveDown(1.5);
            doc.y = Math.max(doc.y, 135);

            // Divider
            doc.strokeColor('#0077b5').lineWidth(1.5).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
            doc.moveDown(1);

            // About / Bio Section
            if (userData.bio && userData.bio.trim()) {
                doc.fontSize(14).fillColor('#0077b5').text("About Me", 50);
                doc.moveDown(0.3);
                doc.fontSize(10.5).fillColor('#444444').text(userData.bio, { align: 'justify', lineGap: 3 });
                doc.moveDown(1);
            }

            // Experience / Past Work Section
            const pastWork = Array.isArray(userData.pastWork) ? userData.pastWork : [];
            if (pastWork.length > 0) {
                doc.fontSize(14).fillColor('#0077b5').text("Experience", 50);
                doc.moveDown(0.5);

                pastWork.forEach((work) => {
                    const company = work.company || work.companyName || "Organization";
                    const position = work.position || "Role";
                    const years = work.years ? ` (${work.years})` : "";

                    doc.fontSize(11).fillColor('#111111').text(`• ${position} at ${company}${years}`);
                    doc.moveDown(0.3);
                });
                doc.moveDown(1);
            }

            // Education Section
            const education = Array.isArray(userData.education) ? userData.education : [];
            if (education.length > 0) {
                doc.fontSize(14).fillColor('#0077b5').text("Education", 50);
                doc.moveDown(0.5);

                education.forEach((edu) => {
                    const degree = edu.degree || "Degree";
                    const field = edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : "";
                    const school = edu.school ? ` - ${edu.school}` : "";

                    doc.fontSize(11).fillColor('#111111').text(`• ${degree}${field}${school}`);
                    doc.moveDown(0.3);
                });
                doc.moveDown(1);
            }

            doc.end();

            stream.on("finish", () => {
                resolve(outputPath);
            });

            stream.on("error", (err) => {
                reject(err);
            });
        } catch (err) {
            reject(err);
        }
    });
};

export const register = async (req, res) => {
    try {

        const {name, email, password, username} = req.body;

        if(!name || !email || !password || !username) return res.status(400).json({message: "All fields are required"})

        const user = await User.findOne({ email });

        if(user) return res.status(400).json({ message: "User already exists"});

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name,
            email,
            password: hashedPassword,
            username
        });

        await newUser.save();

        const profile = new Profile({ userId: newUser._id });
        await profile.save();

        return res.json({ message: "User created" });

    } catch(error) {
        return res.status(500).json({ message: error.message });
    }
}

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if(!email || !password) return res.status(400).json({ message: "All fields are required"})

        const user = await User.findOne({ email });

        if(!user) return res.status(404).json({ message: "User does not exist"});

        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch) return res.status(400).json({ message: "Invalid Credentials" });

        const token = crypto.randomBytes(32).toString("hex");

        await User.updateOne({ _id: user._id }, { token });

        return res.json({ token });
        
    } catch(error) {
        return res.status(500).json({ message: error.message });
    }
}

export const uploadProfilePicture = async (req, res) => {
    const { token } = req.body;

    try {
        const user = await User.findOne({ token: token });

        if(!user) {
            return res.status(404).json({ message: "User not found"})
        }

        user.profilePicture = req.file.filename;

        await user.save();

        return res.json({ message: "Profile Picture Updated" })

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}

export const updateUserProfile = async (req, res) => {
    try {
        const { token, ...newUserData } = req.body;

        const user = await User.findOne({ token: token });
        
        if(!user) {
            return res.status(404).json({ message: "User not found"})
        }

        const { username, email } = newUserData;

        if (username || email) {
            const orConditions = [];
            if (username) orConditions.push({ username });
            if (email) orConditions.push({ email });

            const existingUser = await User.findOne({ $or: orConditions });

            if (existingUser && String(existingUser._id) !== String(user._id)) {
                return res.status(400).json({ message: "Username or email already exists" });
            }
        }

        Object.assign(user, newUserData);

        await user.save();

        return res.json({ message: "User updated" });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}

export const getUserAndProfile = async (req, res) => {
    try {
        const { token } = req.query;

        const user = await User.findOne({ token });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        let userProfile = await Profile.findOne({ userId: user._id });

        // Create profile if it doesn't exist
        if (!userProfile) {
            userProfile = new Profile({
                userId: user._id
            });

            await userProfile.save();
        }

        userProfile = await Profile.findOne({ userId: user._id })
            .populate(
                'userId',
                'name email username profilePicture'
            );

        return res.json(userProfile);

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};

export const updateProfileData = async (req, res) => {
    try {
        const { token, ...newProfileData } = req.body;

        const userProfile = await User.findOne({ token: token });
        
        if(!userProfile) {
            return res.status(404).json({ message: "User not found"})
        }

        const profile_to_update = await Profile.findOne({ userId: userProfile._id });

        Object.assign(profile_to_update, newProfileData);

        await profile_to_update.save();

        return res.json({ message: "Profile updated" });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}

export const getAllUserProfile = async (req, res) => {
    try {
        const profiles = await Profile.find().populate('userId', 'name username email profilePicture');

        return res.json({profiles});

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}

export const downloadProfile = async (req, res) => {
    try {
        const user_id = req.query.id;
        if (!user_id) {
            return res.status(400).json({ message: "User ID is required" });
        }

        let userProfile = await Profile.findOne({ userId: user_id })
            .populate('userId', 'name username email profilePicture');

        if (!userProfile) {
            const user = await User.findById(user_id);
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }
            userProfile = new Profile({ userId: user._id });
            await userProfile.save();
            userProfile = await Profile.findOne({ userId: user._id })
                .populate('userId', 'name username email profilePicture');
        }

        const outputPath = await converUserDataTOPDF(userProfile);

        return res.json({ message: "Download Successful", data: outputPath });
    } catch (err) {
        console.error("Error downloading profile PDF:", err);
        return res.status(500).json({ message: err.message || "Failed to download profile resume" });
    }
}

export const sendConnectionRequest = async (req, res) => {
    const { token, connectionId } = req.body;

    try {
        const user = await User.findOne({ token: token });

        if(!user) {
            return res.status(404).json({ message: "User not found" });
        }
        
        const connectionUser = await User.findOne({ _id: connectionId });

        if(!connectionUser) {
            return res.status(404).json({ message: "Connection User not found" });
        }

        if (String(user._id) === String(connectionUser._id)) {
            return res.status(400).json({ message: "You cannot connect with yourself" });
        }

        const existingRequest = await ConnectionRequest.findOne({
            $or: [
                { userId: user._id, connectionId: connectionUser._id },
                { userId: connectionUser._id, connectionId: user._id }
            ]
        });

        if (existingRequest) {
            if (existingRequest.status_accepted === true) {
                return res.status(400).json({ message: "Already connected" });
            }
            if (existingRequest.status_accepted === null) {
                return res.status(400).json({ message: "Connection request already pending" });
            }
            // If previously rejected, allow re-requesting
            existingRequest.userId = user._id;
            existingRequest.connectionId = connectionUser._id;
            existingRequest.status_accepted = null;
            await existingRequest.save();
            return res.json({ message: "Connection request sent" });
        }

        const request = new ConnectionRequest({
            userId: user._id,
            connectionId: connectionUser._id,
            status_accepted: null
        });

        await request.save();

        return res.json({ message: "Connection request sent" });

    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
}

export const getMyConnectionsRequests = async (req, res) => {
    const token = req.query.token || req.body?.token;

    try {
        const user = await User.findOne({ token });

        if(!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const connections = await ConnectionRequest.find({
            $or: [{ connectionId: user._id }, { userId: user._id }]
        })
            .populate('userId', 'name username email profilePicture')
            .populate('connectionId', 'name username email profilePicture');

        return res.json({ connections });

    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
}

export const whatAreMyConnections = async (req, res) => {
    const token = req.query.token || req.body?.token;

    try {
        const user = await User.findOne({ token });

        if(!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const connections = await ConnectionRequest.find({
            $or: [{ connectionId: user._id }, { userId: user._id }]
        })
            .populate('userId', 'name username email profilePicture')
            .populate('connectionId', 'name username email profilePicture');

        return res.json({ connections });

    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
}

export const acceptConnectionRequest = async (req, res) => {
    const { token, requestId, action_type } = req.body;

    try {
        const user = await User.findOne({ token });

        if(!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const connection = await ConnectionRequest.findOne({ _id: requestId });

        if(!connection) {
            return res.status(404).json({ message: "Connection not found" });
        }

        if(action_type === "accept") {
            connection.status_accepted = true;
        } else {
            connection.status_accepted = false;
        }

        await connection.save();

        return res.json({ message: "Connection request updated" });
        
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
}

export const getUserProfileAndUserBasedOnUsername = async (req, res) => {

    const { username } = req.query;

    try {
        const user = await User.findOne({
            username
        });

        if(!user) {
            return res.status(404).json({ message: "User not found" })
        }

        const userProfile = await Profile.findOne({ userId: user._id})
            .populate('userId', 'name username email profilePicture');

        return res.json({ "profile": userProfile })
    } catch (err) {
        return res.status(500).json({ message: err.message })
    }
}