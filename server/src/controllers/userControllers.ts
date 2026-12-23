
import { Request, Response } from "express";
import User, { type IUser } from "../models/User.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const safeUser = (user: IUser) => ({
  _id: user._id, name: user.name, email: user.email,
  role: user.role, bio: user.bio, profilePicture: user.profilePicture
});

const createAccessToken = (userId: string): string => {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      userId,
    },
    jwtSecret,
    {
      expiresIn: "14d",
    }
  );
};
export const syncGoogleUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { googleId, name, email, profilePicture } = req.body;

    if (typeof googleId !== "string" || !googleId || typeof name !== "string" || !name || typeof email !== "string" || !email) {
      res.status(400).json({
        message: "googleId, name and email are required",
      });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();

    let user = await User.findOne({
      googleId,
    });

    if (user) {

      if (profilePicture) {
        user.profilePicture = profilePicture;
      }

      await user.save();

      const accessToken = createAccessToken(
        user._id.toString()
      );

      res.status(200).json({
        message: "User already exists",
        user: safeUser(user),
        accessToken,
      });

      return;
    }

    if (await User.exists({ email: normalizedEmail })) {
      res.status(409).json({ message: "Existing account requires verified account linking" });
      return;
    }
    user = await User.create({
      googleId,
      name,
      email: normalizedEmail,
      profilePicture: profilePicture ?? "",
      role: "user",
    });

    const accessToken = createAccessToken(
      user._id.toString()
    );

    res.status(201).json({
      message: "User created successfully",
      user: safeUser(user),
      accessToken,
    });
  } catch (error) {
    console.error("Error syncing Google user:", error);

    res.status(500).json({
      message: "Error syncing Google user",
    });
  }
};

export const syncAppleUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { appleId, name, email } = req.body;

    if (typeof appleId !== "string" || !appleId || (email !== undefined && typeof email !== "string")) {
      res.status(400).json({
        message: "appleId is required",
      });
      return;
    }

    const normalizedEmail = email
      ? email.toLowerCase().trim()
      : undefined;

    let user = await User.findOne({
      appleId,
    });

    if (!user) {
      if (!normalizedEmail) {
        res.status(400).json({
          message:
            "Email is required for the first Apple sign in",
        });
        return;
      }

      if (await User.exists({ email: normalizedEmail })) {
        res.status(409).json({ message: "Existing account requires verified account linking" });
        return;
      }
      user = await User.create({
        appleId,
        name: name || "Apple User",
        email: normalizedEmail,
        role: "user",
        profilePicture: "",
      });
    }

    const accessToken = createAccessToken(
      user._id.toString()
    );

    res.status(200).json({
      message: "Apple user synced successfully",
      user: safeUser(user),
      accessToken,
    });
  } catch (error) {
    console.error(
      "Error syncing Apple user:",
      error
    );

    res.status(500).json({
      message: "Error syncing Apple user",
    });
  }
};

export const registerWithEmail = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, email, password } = req.body;

    if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim() || typeof password !== "string" || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      res.status(400).json({
        message: "Name, email and a password of at least 8 characters and at most 72 bytes are required",
      });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      res.status(409).json({
        message: "An account with this email already exists",
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role: "user",
      profilePicture: "",
    });

    const accessToken = createAccessToken(
      user._id.toString()
    );

    res.status(201).json({
      message: "Account created successfully",
      user: safeUser(user),
      accessToken,
    });
  } catch (error) {
    console.error(
      "Error registering email user:",
      error
    );

    res.status(500).json({
      message: "Error creating account",
    });
  }
};

export const loginWithEmail = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string" || !email || !password || Buffer.byteLength(password, "utf8") > 72) {
      res.status(400).json({
        message: "Email and password are required",
      });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+passwordHash");

    if (!user || !user.passwordHash) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordMatches) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    const accessToken = createAccessToken(
      user._id.toString()
    );

    res.status(200).json({
      message: "Login successful",
      user: safeUser(user),
      accessToken,
    });
  } catch (error) {
    console.error("Error logging in with email:", error);

    res.status(500).json({
      message: "Error logging in",
    });
  }
};

export const getUsers = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const users = await User.find().select("name profilePicture role bio");

    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({
      message: "Error getting users",
    });
  }
};