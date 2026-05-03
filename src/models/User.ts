import mongoose, { Document, Schema, Model } from "mongoose";

export interface ICredential {
  credentialID: string;
  publicKey: string;
  counter: number;
  transports?: string[];
}

export interface IUser extends Document {
  username: string;
  credentials: ICredential[];
  createdAt: Date;
  updatedAt: Date;
}

const CredentialSchema = new Schema<ICredential>({
  credentialID: { type: String, required: true },
  publicKey: { type: String, required: true },
  counter: { type: Number, required: true },
  transports: [{ type: String }],
}, { _id: false });

const UserSchema = new Schema<IUser>({
  username: { type: String, required: true, unique: true },
  credentials: { type: [CredentialSchema], default: [] },
}, { timestamps: true });

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
