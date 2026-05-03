import mongoose, { Document, Schema, Model } from "mongoose";

export interface IPollOption {
  _id: mongoose.Types.ObjectId;
  text: string;
  votes: number;
}

export interface IPoll extends Document {
  title: string;
  creatorId: mongoose.Types.ObjectId;
  options: IPollOption[];
  totalVotes: number;
  isClosed: boolean;
  voters: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const PollOptionSchema = new Schema<IPollOption>({
  text: { type: String, required: true },
  votes: { type: Number, default: 0 },
});

const PollSchema = new Schema<IPoll>({
  title: { type: String, required: true },
  creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  options: {
    type: [PollOptionSchema],
    validate: [
      (val: IPollOption[]) => val.length >= 2 && val.length <= 10,
      'Options must be between 2 and 10'
    ]
  },
  totalVotes: { type: Number, default: 0 },
  isClosed: { type: Boolean, default: false },
  voters: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

export const Poll: Model<IPoll> = mongoose.models.Poll || mongoose.model<IPoll>("Poll", PollSchema);
