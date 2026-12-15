import mongoose, { type ClientSession, Schema, model, models } from 'mongoose';

type CounterDoc = { name: string; seq: number };

const counterSchema = new Schema<CounterDoc>(
  { name: { type: String, required: true, unique: true }, seq: { type: Number, required: true } },
  { timestamps: true },
);

export const Counter =
  (models.Counter as mongoose.Model<CounterDoc>) || model<CounterDoc>('Counter', counterSchema);

/**
 * Atomically increment and return the next value of a named counter.
 * `seq` is the last issued number; if the counter does not exist yet it starts from `initial`,
 * so the first value returned is `initial + 1` (order: 10001, product:E: 101).
 */
export async function nextSeq(
  name: string,
  initial: number,
  session?: ClientSession,
): Promise<number> {
  const doc = await Counter.findOneAndUpdate(
    { name },
    [{ $set: { seq: { $add: [{ $ifNull: ['$seq', initial] }, 1] } } }],
    { upsert: true, returnDocument: 'after', session, updatePipeline: true },
  );
  return doc.seq;
}
