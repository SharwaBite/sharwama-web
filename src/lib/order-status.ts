import {
  Ban,
  Bike,
  Check,
  ChefHat,
  CircleCheck,
  Clock,
  PackageCheck,
  ReceiptText,
  RotateCcw,
  TimerOff,
  type LucideIcon,
} from "lucide-react";
import type { MockOrderStatus } from "@/mocks/orders";

export interface OrderStatusMeta {
  /** Full label shown in chips and detail views. */
  label: string;
  /** Two-word status used by the customer tracker. */
  twoWord: string;
  /**
   * Index into ORDER_TRACKING_STAGES for the customer tracker, or -1 when the
   * order has left the happy path (pending, cancelled, expired, refunded).
   */
  step: number;
  /**
   * Colour and border classes only. Each surface composes its own size,
   * padding, and weight so customer and admin chips can differ.
   */
  chip: string;
  icon: LucideIcon;
}

/**
 * Single source of truth for how every order status looks.
 * Keep labels and colours here so tracking, history, and admin never drift.
 */
export const ORDER_STATUS_META: Record<MockOrderStatus, OrderStatusMeta> = {
  PENDING_PAYMENT: {
    label: "Waiting for payment",
    twoWord: "Awaiting pay",
    step: -1,
    chip: "border-stone-200 bg-stone-100 text-stone-600",
    icon: Clock,
  },
  PAID: {
    label: "Paid",
    twoWord: "Order placed",
    step: 0,
    chip: "border-blue-200 bg-blue-50 text-blue-700",
    icon: ReceiptText,
  },
  ACCEPTED: {
    label: "Accepted",
    twoWord: "Order received",
    step: 0,
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    icon: CircleCheck,
  },
  PREPARING: {
    label: "Preparing",
    twoWord: "Being made",
    step: 1,
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    icon: ChefHat,
  },
  READY: {
    label: "Ready",
    twoWord: "Wrapped hot",
    step: 2,
    chip: "border-[#F97316]/30 bg-[#FFEDD5] text-[#9A3412]",
    icon: PackageCheck,
  },
  OUT_FOR_DELIVERY: {
    label: "Out for delivery",
    twoWord: "Rider moving",
    step: 3,
    chip: "border-purple-200 bg-purple-50 text-purple-700",
    icon: Bike,
  },
  DELIVERED: {
    label: "Delivered",
    twoWord: "Enjoy hot",
    step: 4,
    chip: "border-green-200 bg-green-50 text-[#15803D]",
    icon: Check,
  },
  PICKED_UP: {
    label: "Picked up",
    twoWord: "Enjoy hot",
    step: 4,
    chip: "border-green-200 bg-green-50 text-[#15803D]",
    icon: Check,
  },
  CANCELLED: {
    label: "Cancelled",
    twoWord: "Order cancelled",
    step: -1,
    chip: "border-red-200 bg-red-50 text-[#B91C1C]",
    icon: Ban,
  },
  EXPIRED: {
    label: "Expired",
    twoWord: "Payment expired",
    step: -1,
    chip: "border-stone-200 bg-stone-100 text-stone-500",
    icon: TimerOff,
  },
  REFUNDED: {
    label: "Refunded",
    twoWord: "Refund issued",
    step: -1,
    chip: "border-stone-200 bg-stone-100 text-stone-500",
    icon: RotateCcw,
  },
};
