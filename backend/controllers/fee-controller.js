const Fee = require('../models/feeSchema.js');
const Student = require('../models/studentSchema.js');
const Sclass = require('../models/sclassSchema.js');

const computeEffectiveStatus = (fee) => {
    const amount = Number(fee.amount || 0);
    const paid = Number(fee.paidAmount || 0);
    if (paid >= amount && amount > 0) return 'Paid';
    if (fee.dueDate && new Date(fee.dueDate) < new Date(new Date().toDateString())) {
        return 'Overdue';
    }
    return paid > 0 ? 'Partial' : 'Pending';
};

const summarizeFees = (fees) => fees.reduce(
    (summary, fee) => {
        const amount = Number(fee.amount || 0);
        const paid = Number(fee.paidAmount || 0);
        const balance = Math.max(0, amount - paid);
        const status = computeEffectiveStatus(fee);
        summary.totalBilled += amount;
        summary.totalCollected += paid;
        summary.totalPending += balance;
        if (status === 'Paid') summary.paidCount += 1;
        else if (status === 'Overdue') summary.overdueCount += 1;
        else summary.pendingCount += 1;
        return summary;
    },
    { totalBilled: 0, totalCollected: 0, totalPending: 0, paidCount: 0, pendingCount: 0, overdueCount: 0 }
);

const populateFees = async (fees) => {
    await Promise.all(fees.map(async (fee) => {
        await fee.populate('student', 'name rollNum email');
        await fee.populate('sclassName', 'sclassName');
    }));
    return fees
        .map((fee) => ({
            ...fee.toObject(),
            effectiveStatus: computeEffectiveStatus(fee),
            balance: Math.max(0, Number(fee.amount || 0) - Number(fee.paidAmount || 0)),
        }))
        .sort((a, b) => new Date(b.createdAt || b.dueDate) - new Date(a.createdAt || a.dueDate));
};

const feeCreate = async (req, res) => {
    try {
        const { title, amount, dueDate, student, sclassName, applyToClass, category, notes } = req.body || {};
        const schoolId = req.user.schoolId;
        const parsedAmount = Number(amount);

        if (!title || !title.trim() || !dueDate || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            return res.status(400).send({ message: 'Fee title, positive amount, and due date are required' });
        }

        let targetStudents = [];
        if (applyToClass && sclassName) {
            const studentClass = await Sclass.findOne({ _id: sclassName, school: schoolId });
            if (!studentClass) {
                return res.status(400).send({ message: 'Selected class was not found in your school' });
            }
            targetStudents = await Student.find({ sclassName, school: schoolId });
            if (!targetStudents.length) {
                return res.status(400).send({ message: 'No students found in the selected class' });
            }
        } else if (student) {
            const studentDoc = await Student.findOne({ _id: student, school: schoolId });
            if (!studentDoc) {
                return res.status(400).send({ message: 'Selected student was not found in your school' });
            }
            targetStudents = [studentDoc];
        } else {
            return res.status(400).send({ message: 'Select a student or apply the fee to a class' });
        }

        const createdFees = await Fee.insertMany(targetStudents.map((target) => ({
            school: schoolId,
            student: target._id,
            sclassName: target.sclassName,
            title: title.trim(),
            category: typeof category === 'string' && category.trim() ? category.trim() : 'Tuition',
            notes: typeof notes === 'string' ? notes.trim() : '',
            amount: parsedAmount,
            paidAmount: 0,
            dueDate: new Date(dueDate),
            status: 'Pending',
            payments: [],
            createdAt: new Date(),
        })));

        const populated = await populateFees(createdFees);
        return res.status(201).send(populated);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to create fee invoice' });
    }
};

const feeList = async (req, res) => {
    try {
        const filter = { school: req.params.id };
        if (req.query.sclassName) filter.sclassName = req.query.sclassName;
        const fees = await Fee.find(filter);
        const populated = await populateFees(fees);
        return res.send({
            fees: populated,
            summary: summarizeFees(fees),
        });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load school fees' });
    }
};

const studentFees = async (req, res) => {
    try {
        const fees = await Fee.find({ student: req.params.id });
        const populated = await populateFees(fees);
        return res.send({
            fees: populated,
            summary: summarizeFees(fees),
        });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load student fees' });
    }
};

const feePay = async (req, res) => {
    try {
        const fee = await Fee.findById(req.params.id);
        if (!fee) {
            return res.status(404).send({ message: 'Fee invoice not found' });
        }
        if (req.user.role === 'Student' && String(fee.student) !== String(req.user.recordId)) {
            return res.status(403).send({ message: 'You can only pay your own fee invoices' });
        }

        const amount = Number(fee.amount || 0);
        const alreadyPaid = Number(fee.paidAmount || 0);
        const remaining = Math.max(0, amount - alreadyPaid);
        if (remaining <= 0) {
            return res.status(400).send({ message: 'This invoice is already fully paid' });
        }

        const paymentAmount = req.body?.amount !== undefined ? Number(req.body.amount) : remaining;
        if (!Number.isFinite(paymentAmount) || paymentAmount <= 0 || paymentAmount > remaining) {
            return res.status(400).send({ message: `Payment amount must be between 1 and ${remaining}` });
        }

        const nextPaid = alreadyPaid + paymentAmount;
        fee.paidAmount = nextPaid;
        fee.status = nextPaid >= amount ? 'Paid' : 'Partial';
        fee.payments = [
            ...(Array.isArray(fee.payments) ? fee.payments : []),
            {
                amount: paymentAmount,
                method: typeof req.body?.method === 'string' && req.body.method.trim() ? req.body.method.trim() : 'Online',
                note: typeof req.body?.note === 'string' ? req.body.note.trim() : '',
                paidAt: new Date(),
                recordedBy: req.user.role,
            },
        ];
        await fee.save();
        const [populated] = await populateFees([fee]);
        return res.send(populated);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to record fee payment' });
    }
};

const feeDelete = async (req, res) => {
    try {
        const deleted = await Fee.findByIdAndDelete(req.params.id);
        return deleted ? res.send(deleted) : res.status(404).send({ message: 'Fee invoice not found' });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete fee invoice' });
    }
};

module.exports = {
    feeCreate,
    feeList,
    studentFees,
    feePay,
    feeDelete,
};
