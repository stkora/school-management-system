const Sclass = require('../models/sclassSchema.js');
const Student = require('../models/studentSchema.js');
const Subject = require('../models/subjectSchema.js');
const Teacher = require('../models/teacherSchema.js');
const { deleteManagedUser } = require('../services/user-profile');

const sclassCreate = async (req, res) => {
    try {
        const schoolId = req.user.schoolId;
        const sclass = new Sclass({
            sclassName: req.body.sclassName,
            school: schoolId
        });

        const existingSclassByName = await Sclass.findOne({
            sclassName: req.body.sclassName,
            school: schoolId
        });

        if (existingSclassByName) {
            res.send({ message: 'Sorry this class name already exists' });
        }
        else {
            const result = await sclass.save();
            res.send(result);
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const sclassList = async (req, res) => {
    try {
        let sclasses = await Sclass.find({ school: req.params.id })
        if (sclasses.length > 0) {
            res.send(sclasses)
        } else {
            res.send({ message: "No sclasses found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getSclassDetail = async (req, res) => {
    try {
        let sclass = await Sclass.findById(req.params.id);
        if (sclass) {
            sclass = await sclass.populate("school", "schoolName")
            res.send(sclass);
        }
        else {
            res.send({ message: "No class found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

const getSclassStudents = async (req, res) => {
    try {
        let students = await Student.find({ sclassName: req.params.id })
        if (students.length > 0) {
            let modifiedStudents = students.map((student) => {
                return { ...student._doc, password: undefined };
            });
            res.send(modifiedStudents);
        } else {
            res.send({ message: "No students found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

const deleteSclass = async (req, res) => {
    try {
        const classRecord = await Sclass.findById(req.params.id);
        if (!classRecord) {
            return res.status(404).send({ message: "Class not found" });
        }
        const [students, teachers] = await Promise.all([
            Student.find({ sclassName: req.params.id }),
            Teacher.find({ teachSclass: req.params.id }),
        ]);
        await Promise.all([
            ...students.map((student) => deleteManagedUser(student.authUid)),
            ...teachers.map((teacher) => deleteManagedUser(teacher.authUid)),
        ]);
        const deletedClass = await Sclass.findByIdAndDelete(req.params.id);
        await Student.deleteMany({ sclassName: req.params.id });
        await Subject.deleteMany({ sclassName: req.params.id });
        await Teacher.deleteMany({ teachSclass: req.params.id });
        return res.send(deletedClass);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete class and its records' });
    }
}

const deleteSclasses = async (req, res) => {
    try {
        const classes = await Sclass.find({ school: req.params.id });
        if (classes.length === 0) {
            return res.send({ message: "No classes found to delete" });
        }
        const [students, teachers] = await Promise.all([
            Student.find({ school: req.params.id }),
            Teacher.find({ school: req.params.id }),
        ]);
        await Promise.all([
            ...students.map((student) => deleteManagedUser(student.authUid)),
            ...teachers.map((teacher) => deleteManagedUser(teacher.authUid)),
        ]);
        const deletedClasses = await Sclass.deleteMany({ school: req.params.id });
        await Student.deleteMany({ school: req.params.id });
        await Subject.deleteMany({ school: req.params.id });
        await Teacher.deleteMany({ school: req.params.id });
        return res.send(deletedClasses);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete school classes and associated records' });
    }
}


module.exports = { sclassCreate, sclassList, deleteSclass, deleteSclasses, getSclassDetail, getSclassStudents };