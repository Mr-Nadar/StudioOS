const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    amount:          { type: Number, required: true, min: 0 },
    paymentDate:     { type: String, required: true },
    paymentMode:     { type: String, default: "Cash" },
    remarks:         { type: String, default: "" },
    referenceNumber: { type: String, default: "" },
  },
  { timestamps: true }
);

const Payment = mongoose.model("Payment", paymentSchema);

class PaymentModel {
  /**
   * Get all payments for a specific project
   */
  static async getPaymentsByProject(projectId) {
    return Payment.find({ projectId }).sort({ paymentDate: -1, createdAt: -1 });
  }

  /**
   * Get a single payment by ID
   */
  static async getPaymentById(id) {
    return Payment.findById(id);
  }

  /**
   * Get all payments (with optional pagination), joined with project info
   */
  static async getAllPayments(limit = 50, offset = 0) {
    return Payment.find()
      .populate("projectId", "projectName clientName")
      .sort({ paymentDate: -1, createdAt: -1 })
      .skip(offset)
      .limit(limit);
  }

  /**
   * Get total payment count
   */
  static async getPaymentCount() {
    return Payment.countDocuments();
  }

  /**
   * Get payment statistics
   */
  static async getPaymentStats() {
    const result = await Payment.aggregate([
      {
        $group: {
          _id:           null,
          totalPayments: { $sum: 1 },
          totalAmount:   { $sum: "$amount" },
          averageAmount: { $avg: "$amount" },
          minAmount:     { $min: "$amount" },
          maxAmount:     { $max: "$amount" },
        },
      },
    ]);
    return (
      result[0] || {
        totalPayments: 0,
        totalAmount:   0,
        averageAmount: 0,
        minAmount:     0,
        maxAmount:     0,
      }
    );
  }

  /**
   * Get payments within a date range
   */
  static async getPaymentsByDateRange(startDate, endDate) {
    return Payment.find({
      paymentDate: { $gte: startDate, $lte: endDate },
    }).sort({ paymentDate: -1 });
  }

  /**
   * Create a new payment and update the related project's advance & balance
   */
  static async createPayment(paymentData) {
    const { projectId, amount, paymentDate, paymentMode, remarks, referenceNumber } =
      paymentData;

    const Project = mongoose.model("Project");
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      throw new Error("Amount must be greater than 0");
    }

    const project = await Project.findById(projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    const payment = await new Payment({
      projectId, amount: numericAmount, paymentDate,
      paymentMode: paymentMode || "Cash",
      remarks:     remarks     || "",
      referenceNumber: referenceNumber || "",
    }).save();

    project.advance = Number(project.advance || 0) + numericAmount;
    project.balance = Math.max(Number(project.totalAmount || 0) - project.advance, 0);
    await project.save();

    return payment;
  }

  /**
   * Update a payment and adjust the project's advance & balance accordingly
   */
  static async updatePayment(id, paymentData) {
    const { amount, paymentDate, paymentMode, remarks, referenceNumber } = paymentData;

    const Project = mongoose.model("Project");

    const oldPayment = await Payment.findById(id);
    if (!oldPayment) return null;

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      throw new Error("Amount must be greater than 0");
    }

    const amountDifference = numericAmount - Number(oldPayment.amount || 0);

    const updated = await Payment.findByIdAndUpdate(
      id,
      { amount: numericAmount, paymentDate, paymentMode, remarks, referenceNumber },
      { returnDocument: "after", runValidators: true }
    );

    if (amountDifference !== 0) {
      const project = await Project.findById(oldPayment.projectId);
      if (project) {
        project.advance = Number(project.advance || 0) + amountDifference;
        project.balance = Math.max(Number(project.totalAmount || 0) - project.advance, 0);
        await project.save();
      }
    }

    return updated;
  }

  /**
   * Delete a payment and revert the project's advance & balance
   */
  static async deletePayment(id) {
    const Project = mongoose.model("Project");

    const payment = await Payment.findById(id);
    if (!payment) return { success: false };

    await Payment.findByIdAndDelete(id);

    const project = await Project.findById(payment.projectId);
    if (project) {
      project.advance = Math.max(Number(project.advance || 0) - Number(payment.amount || 0), 0);
      project.balance = Math.max(Number(project.totalAmount || 0) - project.advance, 0);
      await project.save();
    }

    return { success: true };
  }

  /**
   * Get payment mode distribution
   */
  static async getPaymentModeStats() {
    return Payment.aggregate([
      {
        $group: {
          _id:         "$paymentMode",
          count:       { $sum: 1 },
          totalAmount: { $sum: "$amount" },
        },
      },
      { $sort: { totalAmount: -1 } },
      { $project: { paymentMode: "$_id", count: 1, totalAmount: 1, _id: 0 } },
    ]);
  }

  /**
   * Get projects with a pending balance (balance > 0)
   */
  static async getPendingPayments() {
    const Project = mongoose.model("Project");
    return Project.find({ balance: { $gt: 0 } }).sort({ updatedAt: -1 });
  }
}

module.exports = PaymentModel;
