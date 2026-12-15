

import mongoose, { Schema, type Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import type { IUserWithPassword } from '@streamvault/shared';

export interface UserDocument extends Omit<IUserWithPassword, '_id'>, Document {
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<UserDocument>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false, 
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    avatarUrl: {
      type: String,
      default: function (this: any) {
        return `https://api.dicebear.com/7.x/avataaars/svg?seed=${this.username || 'user'}`;
      },
    },
    channelDescription: { type: String, maxlength: 500 },
    subscriberCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      
      transform(_doc, ret) {
        delete (ret as any).password;
        delete (ret as any).__v;
        return ret;
      },
    },
  },
);


userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});


userSchema.methods.comparePassword = async function (
  candidate: string,
): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model<UserDocument>('User', userSchema);
