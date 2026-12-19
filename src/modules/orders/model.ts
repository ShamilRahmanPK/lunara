import mongoose, { Schema, model, models, type Types } from 'mongoose';
import { ORDER_STATUSES, type OrderStatus } from './status-machine';

export type OrderItem = {
  productId: Types.ObjectId;
  sku: string;
  code: string;
  title: string;
  image?: string;
  variantLabel?: string;
  price: number;
  qty: number;
  /** Pieces we did not have in stock when a forced order was saved. Not put back if the order is cancelled. */
  stockShort?: number;
};

export type OrderDoc = {
  orderNumber: string;
  source: 'whatsapp' | 'website';
  userId?: Types.ObjectId;
  customer: { name: string; phone: string; email?: string };
  address: {
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    district?: string;
    state: string;
    pincode: string;
    country: 'IN';
  };
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  codFee: number;
  total: number;
  couponCode?: string;
  paymentMethod: 'upi_manual' | 'bank_transfer' | 'cash' | 'razorpay' | 'cod';
  payment: {
    provider: 'manual' | 'razorpay';
    providerOrderId?: string;
    providerPaymentId?: string;
    reference?: string;
    status: 'pending' | 'paid' | 'failed' | 'refunded';
    paidAt?: Date;
  };
  status: OrderStatus;
  statusHistory: {
    status: OrderStatus;
    at: Date;
    by: 'admin' | 'system' | 'webhook';
    adminId?: Types.ObjectId;
    note?: string;
  }[];
  shipping: {
    carrier?: 'india_post' | 'shiprocket';
    shipmentId?: string;
    courierName?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    postedAt?: Date;
    deliveredAt?: Date;
  };
  notes?: string;
  /** SKUs forced through with insufficient stock (createManualOrder force:true). */
  stockFlags?: string[];
  createdAt?: Date;
  updatedAt?: Date;
};

const money = { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger };

const orderSchema = new Schema<OrderDoc>(
  {
    orderNumber: { type: String, required: true, unique: true },
    source: { type: String, enum: ['whatsapp', 'website'], required: true, default: 'whatsapp' },
    userId: { type: Schema.Types.ObjectId },
    customer: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true },
      email: String,
    },
    address: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      line2: String,
      city: { type: String, required: true },
      district: String,
      state: { type: String, required: true },
      pincode: { type: String, required: true, match: /^\d{6}$/ },
      country: { type: String, enum: ['IN'], default: 'IN' },
    },
    items: {
      type: [
        new Schema<OrderItem>(
          {
            productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
            sku: { type: String, required: true },
            code: { type: String, required: true },
            title: { type: String, required: true },
            image: String,
            variantLabel: String,
            price: { type: Number, required: true, min: 0, validate: Number.isInteger },
            qty: { type: Number, required: true, min: 1, validate: Number.isInteger },
            stockShort: { type: Number, min: 1, validate: Number.isInteger },
          },
          { _id: false },
        ),
      ],
      validate: [(v: OrderItem[]) => v.length >= 1, 'An order needs at least one item'],
    },
    subtotal: money,
    discount: money,
    shippingFee: money,
    codFee: money,
    total: money,
    couponCode: String,
    paymentMethod: {
      type: String,
      enum: ['upi_manual', 'bank_transfer', 'cash', 'razorpay', 'cod'],
      required: true,
    },
    payment: {
      provider: { type: String, enum: ['manual', 'razorpay'], required: true, default: 'manual' },
      providerOrderId: String,
      providerPaymentId: String,
      reference: String,
      status: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        required: true,
        default: 'pending',
      },
      paidAt: Date,
    },
    status: { type: String, enum: ORDER_STATUSES, required: true },
    statusHistory: [
      new Schema(
        {
          status: { type: String, enum: ORDER_STATUSES, required: true },
          at: { type: Date, required: true },
          by: { type: String, enum: ['admin', 'system', 'webhook'], required: true },
          adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
          note: String,
        },
        { _id: false },
      ),
    ],
    shipping: {
      carrier: { type: String, enum: ['india_post', 'shiprocket'] },
      shipmentId: String,
      courierName: String,
      trackingNumber: String,
      trackingUrl: String,
      postedAt: Date,
      deliveredAt: Date,
    },
    notes: String,
    stockFlags: [String],
  },
  { timestamps: true },
);
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ 'customer.phone': 1 });
orderSchema.index({ userId: 1 });
orderSchema.index({ 'shipping.trackingNumber': 1 });
orderSchema.index({ 'payment.providerPaymentId': 1 }, { unique: true, sparse: true });

export const Order =
  (models.Order as mongoose.Model<OrderDoc>) || model<OrderDoc>('Order', orderSchema);
