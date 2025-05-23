const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const multer = require("multer");
const fs = require("fs");

const app = express();
const PORT = 3000;

const mongoURI =
  "mongodb+srv://fbmuser:fbmuser@cluster0.ml0ghqj.mongodb.net/framesByMaheshDB?retryWrites=true&w=majority&appName=Cluster0";

mongoose
  .connect(mongoURI, {})
  .then(() => console.log("MongoDB Connected successfully!"))
  .catch((err) => console.error("MongoDB Connection Error:", err));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "images/uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, "portfolio-" + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
      return cb(new Error("Only image files are allowed!"), false);
    }
    cb(null, true);
  },
});

// Schemas
const enquirySchema = new mongoose.Schema({
  name: { type: String, required: [true, "Your name is required"] },
  email: {
    type: String,
    required: [true, "Your email is required"],
    lowercase: true,
    trim: true,
  },
  mobile: { type: String, required: [true, "Your phone number is required"] },
  enquiry_type: {
    type: String,
    required: [true, "Please select an enquiry type"],
  },
  child_dob: { type: Date },
  child_weight_kg: { type: Number },
  gender: { type: String },
  address: { type: String },
  allergies: { type: String },
  preferred_package: { type: String },
  shoot_date: { type: Date },
  time_slot: {
    type: String,
    enum: ["Morning", "Afternoon", "Evening"],
    required: false,
  },
  submissionDate: { type: Date, default: Date.now },
});

const imageSchema = new mongoose.Schema({
  path: { type: String, required: true },
  alt: { type: String, default: "Portfolio Image" },
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  uploadDate: { type: Date, default: Date.now },
});

const bookingSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  mobile: { type: String, required: true },
  enquiry_type: { type: String, required: true },
  child_dob: { type: Date },
  child_weight_kg: { type: Number },
  gender: { type: String },
  address: { type: String },
  allergies: { type: String },
  preferred_package: { type: String },
  shoot_date: { type: Date },
  time_slot: {
    type: String,
    enum: ["Morning", "Afternoon", "Evening"],
    required: false,
  },
  status: { type: String, default: "Confirmed" },
  payment_status: { type: String, default: "Pending" },
  notes: { type: String },
  original_enquiry_id: { type: mongoose.Schema.Types.ObjectId, ref: "Enquiry" },
  created_at: { type: Date, default: Date.now },
});

const blockedDateSchema = new mongoose.Schema({
  start_date: { type: Date, required: true },
  end_date: { type: Date, required: true },
  reason: { type: String, default: "Blocked by admin" },
  created_at: { type: Date, default: Date.now },
});

// New Package Schema
const packageSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  price: { type: Number, required: true },
  description: { type: String },
  features: [{ type: String }],
  active: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now }
});

// Models
const Enquiry = mongoose.model("Enquiry", enquirySchema);
const Image = mongoose.model("Image", imageSchema);
const Booking = mongoose.model("Booking", bookingSchema);
const BlockedDate = mongoose.model("BlockedDate", blockedDateSchema);
const Package = mongoose.model("Package", packageSchema);

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use("/css", express.static(path.join(__dirname, "css")));
app.use("/images", express.static(path.join(__dirname, "images")));
app.use(express.static(path.join(__dirname)));

// Routes
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "framesbymahesh.html"));
});

app.get("/framesbymaheshform.html", (req, res) => {
  res.sendFile(path.join(__dirname, "framesbymaheshform.html"));
});

app.get("/adminpage.html", (req, res) => {
  res.sendFile(path.join(__dirname, "adminpage.html"));
});

app.get("/packages.html", (req, res) => {
  res.sendFile(path.join(__dirname, "packages.html"));
});

// Package API Endpoints
app.get("/api/packages", async (req, res) => {
  try {
    const packages = await Package.find({ active: true }).sort({ order: 1, name: 1 });
    res.json(packages);
  } catch (error) {
    console.error("Error fetching packages:", error);
    res.status(500).json({ error: "Failed to fetch packages" });
  }
});

// Add this GET route for a single package
app.get("/api/packages/:id", async (req, res) => {
  try {
      const packageId = req.params.id;
      const pkg = await Package.findById(packageId);
      if (!pkg) {
          return res.status(404).json({ message: 'Package not found' });
      }
      res.status(200).json(pkg);
  } catch (error) {
      console.error('Error fetching single package:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
  }
});


app.get("/api/packages/all", async (req, res) => {
  try {
    const packages = await Package.find().sort({ order: 1, name: 1 });
    res.json(packages);
  } catch (error) {
    console.error("Error fetching all packages:", error);
    res.status(500).json({ error: "Failed to fetch packages" });
  }
});

app.post("/api/packages", async (req, res) => {
  try {
    const { name, price, description, features, active, order } = req.body;
    
    const newPackage = new Package({
      name,
      price,
      description,
      features: features || [],
      active: active !== undefined ? active : true,
      order: order || 0
    });

    const savedPackage = await newPackage.save();
    res.json({
      success: true,
      message: "Package created successfully",
      package: savedPackage
    });
  } catch (error) {
    console.error("Error creating package:", error);
    if (error.code === 11000) {
      res.status(400).json({ error: "Package name already exists" });
    } else {
      res.status(500).json({ error: "Failed to create package" });
    }
  }
});

app.put("/api/packages/:id", async (req, res) => {
  try {
    const { name, price, description, features, active, order } = req.body;
    
    const updatedPackage = await Package.findByIdAndUpdate(
      req.params.id,
      {
        name,
        price,
        description,
        features: features || [],
        active: active !== undefined ? active : true,
        order: order || 0,
        updated_at: new Date()
      },
      { new: true, runValidators: true }
    );

    if (!updatedPackage) {
      return res.status(404).json({ error: "Package not found" });
    }

    res.json({
      success: true,
      message: "Package updated successfully",
      package: updatedPackage
    });
  } catch (error) {
    console.error("Error updating package:", error);
    if (error.code === 11000) {
      res.status(400).json({ error: "Package name already exists" });
    } else {
      res.status(500).json({ error: "Failed to update package" });
    }
  }
});

app.delete("/api/packages/:id", async (req, res) => {
  try {
    const deletedPackage = await Package.findByIdAndDelete(req.params.id);
    
    if (!deletedPackage) {
      return res.status(404).json({ error: "Package not found" });
    }

    res.json({
      success: true,
      message: "Package deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting package:", error);
    res.status(500).json({ error: "Failed to delete package" });
  }
});

// Existing API Endpoints (updated for new schema)
app.get("/api/enquiries", async (req, res) => {
  try {
    const enquiries = await Enquiry.find().sort({ submissionDate: -1 });
    res.json(enquiries);
  } catch (error) {
    console.error("Error fetching enquiries:", error);
    res.status(500).json({ error: "Failed to fetch enquiries" });
  }
});

app.get("/api/bookings", async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ created_at: -1 });
    res.json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

app.get("/api/blocked-dates", async (req, res) => {
  try {
    const blockedDates = await BlockedDate.find().sort({ start_date: 1 });
    res.json(blockedDates);
  } catch (error) {
    console.error("Error fetching blocked dates:", error);
    res.status(500).json({ error: "Failed to fetch blocked dates" });
  }
});

app.get("/api/booked-dates", async (req, res) => {
  try {
    const bookings = await Booking.find({ shoot_date: { $exists: true, $ne: null } });
    const blockedDates = await BlockedDate.find();

    const bookedDates = [];

    bookings.forEach((booking) => {
      if (booking.shoot_date) {
        const date = new Date(booking.shoot_date);
        bookedDates.push(date.toISOString().split("T")[0]);
      }
    });

    blockedDates.forEach((blockedDate) => {
      const start = new Date(blockedDate.start_date);
      const end = new Date(blockedDate.end_date);

      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);

      for (
        let day = new Date(start);
        day <= end;
        day.setDate(day.getDate() + 1)
      ) {
        bookedDates.push(new Date(day).toISOString().split("T")[0]);
      }
    });

    const uniqueBookedDates = [...new Set(bookedDates)];
    res.json(uniqueBookedDates);
  } catch (error) {
    console.error("Error fetching booked dates:", error);
    res.status(500).json({ error: "Failed to fetch booked dates" });
  }
});

app.get("/api/images", async (req, res) => {
  try {
    const images = await Image.find({ active: true }).sort({ order: 1 });
    res.json(images);
  } catch (error) {
    console.error("Error fetching images:", error);
    res.status(500).json({ error: "Failed to fetch images" });
  }
});

app.post("/api/upload-image", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const relativePath = "/images/uploads/" + req.file.filename;

    const newImage = new Image({
      path: relativePath,
      alt: req.body.alt || "Portfolio Image",
      order: req.body.order || 0,
    });

    await newImage.save();
    res.json({
      success: true,
      message: "Image uploaded successfully",
      image: newImage,
    });
  } catch (error) {
    console.error("Error uploading image:", error);
    res.status(500).json({ error: "Failed to upload image" });
  }
});

app.delete("/api/images/:id", async (req, res) => {
  try {
    const image = await Image.findById(req.params.id);

    if (!image) {
      return res.status(404).json({ error: "Image not found" });
    }

    const imagePath = path.join(__dirname, image.path);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    await Image.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Image deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting image:", error);
    res.status(500).json({ error: "Failed to delete image" });
  }
});

app.post("/api/convert-to-booking/:id", async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({ error: "Enquiry not found" });
    }

    const newBooking = new Booking({
      name: enquiry.name,
      email: enquiry.email,
      mobile: enquiry.mobile,
      enquiry_type: enquiry.enquiry_type,
      child_dob: enquiry.child_dob,
      child_weight_kg: enquiry.child_weight_kg,
      gender: enquiry.gender,
      address: enquiry.address,
      allergies: enquiry.allergies,
      preferred_package: enquiry.preferred_package,
      shoot_date: enquiry.shoot_date,
      time_slot: enquiry.time_slot,
      status: req.body.status || "Confirmed",
      payment_status: req.body.payment_status || "Pending",
      notes: req.body.notes || "",
      original_enquiry_id: enquiry._id,
    });

    const savedBooking = await newBooking.save();
    await Enquiry.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Enquiry converted to booking and original enquiry deleted",
      booking: savedBooking,
    });
  } catch (error) {
    console.error("Error converting enquiry to booking:", error);
    res.status(500).json({ error: "Failed to convert enquiry to booking" });
  }
});

app.put("/api/enquiries/:id", async (req, res) => {
  try {
    const enquiryId = req.params.id;
    const updateData = req.body;

    // Convert child_dob and shoot_date
    if (updateData.child_dob) {
      const [year, month, day] = updateData.child_dob.split("-").map(Number);
      updateData.child_dob = new Date(year, month - 1, day, 12, 0, 0);
    }
    if (updateData.shoot_date) {
      const [year, month, day] = updateData.shoot_date.split("-").map(Number);
      updateData.shoot_date = new Date(year, month - 1, day, 12, 0, 0);
    }

    // --- ADD THIS CHECK FOR time_slot ---
    if (updateData.time_slot === '') {
        updateData.time_slot = null; // Set empty string to null for optional enum
    }

    // Your existing validation for invalid enum values (this is good to keep)
    if (updateData.time_slot && !["Morning", "Afternoon", "Evening"].includes(updateData.time_slot)) {
        return res.status(400).json({ error: "Invalid time slot provided. Must be 'Morning', 'Afternoon', or 'Evening'." });
    }
    // --- END ADDITION ---

    const updatedEnquiry = await Enquiry.findByIdAndUpdate(
      enquiryId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedEnquiry) {
      return res.status(404).json({ error: "Enquiry not found" });
    }

    res.json({
      success: true,
      message: "Enquiry updated successfully",
      enquiry: updatedEnquiry,
    });
  } catch (error) {
    console.error("Error updating enquiry:", error);
    res.status(500).json({ error: "Failed to update enquiry" });
  }
});

app.delete("/api/enquiries/:id", async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({ error: "Enquiry not found" });
    }

    await Enquiry.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Enquiry deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting enquiry:", error);
    res.status(500).json({ error: "Failed to delete enquiry" });
  }
});

app.post("/submit-enquiry", async (req, res) => {
  console.log("Received basic enquiry submission:");
  console.log(req.body);

  try {
    const newEnquiry = new Enquiry({
      name: req.body.name,
      email: req.body.email,
      mobile: req.body.mobile,
      enquiry_type: req.body.enquiry_type,
    });

    const savedEnquiry = await newEnquiry.save();
    console.log("Basic enquiry saved successfully:", savedEnquiry._id);

    res.sendFile(path.join(__dirname, "success.html"));
  } catch (error) {
    console.error("Error saving enquiry:", error.message);

    if (error.name === "ValidationError") {
      const errorMessages = Object.values(error.errors)
        .map((el) => el.message)
        .join(", ");
      console.error("Validation Errors:", errorMessages);
      res.status(400).sendFile(path.join(__dirname, "error.html"));
    } else {
      res.status(500).sendFile(path.join(__dirname, "error.html"));
    }
  }
});

app.put("/api/bookings/:id", async (req, res) => {
  try {
    const bookingId = req.params.id;
    const updateData = req.body;

    if (updateData.child_dob) {
      const [year, month, day] = updateData.child_dob.split("-").map(Number);
      updateData.child_dob = new Date(year, month - 1, day, 12, 0, 0);
    }

    if (updateData.shoot_date) {
      const [year, month, day] = updateData.shoot_date.split("-").map(Number);
      updateData.shoot_date = new Date(year, month - 1, day, 12, 0, 0);
    }

    if (updateData.time_slot && !["Morning", "Afternoon", "Evening"].includes(updateData.time_slot)) {
        return res.status(400).json({ error: "Invalid time slot provided. Must be 'Morning', 'Afternoon', or 'Evening'." });
    }

    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedBooking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    res.json({
      success: true,
      message: "Booking updated successfully",
      booking: updatedBooking,
    });
  } catch (error) {
    console.error("Error updating booking:", error);
    res.status(500).json({ error: "Failed to update booking" });
  }
});

app.put("/api/bookings/:id", async (req, res) => {
  try {
    const bookingId = req.params.id;
    const updateData = req.body;

    // Convert child_dob and shoot_date
    if (updateData.child_dob) {
      const [year, month, day] = updateData.child_dob.split("-").map(Number);
      updateData.child_dob = new Date(year, month - 1, day, 12, 0, 0);
    }
    if (updateData.shoot_date) {
      const [year, month, day] = updateData.shoot_date.split("-").map(Number);
      updateData.shoot_date = new Date(year, month - 1, day, 12, 0, 0);
    }

    // --- ADD THIS CHECK FOR time_slot ---
    if (updateData.time_slot === '') {
        updateData.time_slot = null; // Set empty string to null for optional enum
    }
    
    // Your existing validation for invalid enum values (this is good to keep)
    if (updateData.time_slot && !["Morning", "Afternoon", "Evening"].includes(updateData.time_slot)) {
        return res.status(400).json({ error: "Invalid time slot provided. Must be 'Morning', 'Afternoon', or 'Evening'." });
    }
    // --- END ADDITION ---

    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedBooking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    res.json({
      success: true,
      message: "Booking updated successfully",
      booking: updatedBooking,
    });
  } catch (error) {
    console.error("Error updating booking:", error);
    res.status(500).json({ error: "Failed to update booking" });
  }
});

app.post("/api/block-dates", async (req, res) => {
  try {
    const { start_date, end_date, reason } = req.body;

    if (!start_date || !end_date) {
      return res
        .status(400)
        .json({ error: "Start date and end date are required" });
    }

    const [startYear, startMonth, startDay] = start_date.split("-").map(Number);
    const [endYear, endMonth, endDay] = end_date.split("-").map(Number);

    const startDateObj = new Date(
      startYear,
      startMonth - 1,
      startDay,
      12,
      0,
    );
    const endDateObj = new Date(endYear, endMonth - 1, endDay, 12, 0, 0);

    const newBlockedDate = new BlockedDate({
      start_date: startDateObj,
      end_date: endDateObj,
      reason: reason || "Blocked by admin",
    });

    const savedBlockedDate = await newBlockedDate.save();

    res.json({
      success: true,
      message: "Dates blocked successfully",
      blockedDate: savedBlockedDate,
    });
  } catch (error) {
    console.error("Error blocking dates:", error);
    res.status(500).json({ error: "Failed to block dates" });
  }
});

app.delete("/api/blocked-dates/:id", async (req, res) => {
  try {
    const blockedDateId = req.params.id;

    const blockedDate = await BlockedDate.findById(blockedDateId);

    if (!blockedDate) {
      return res.status(404).json({ error: "Blocked date not found" });
    }

    await BlockedDate.findByIdAndDelete(blockedDateId);

    res.json({
      success: true,
      message: "Date unblocked successfully",
    });
  } catch (error) {
    console.error("Error unblocking date:", error);
    res.status(500).json({ error: "Failed to unblock date" });
  }
});

async function isDateBlocked(singleDate) {
  const blockedDates = await BlockedDate.find();

  const checkDate = singleDate instanceof Date ? singleDate : new Date(singleDate);
  checkDate.setHours(0, 0, 0, 0);

  for (const blockedDate of blockedDates) {
    const blockStart = new Date(blockedDate.start_date);
    const blockEnd = new Date(blockedDate.end_date);

    blockStart.setHours(0, 0, 0, 0);
    blockEnd.setHours(23, 59, 59, 999);

    if (checkDate >= blockStart && checkDate <= blockEnd) {
      return {
        blocked: true,
        reason: blockedDate.reason,
      };
    }
  }

  return { blocked: false };
}

function createUTCDate(dateString) {
  if (!dateString) return null;
  
  return new Date(dateString + 'T12:00:00Z');
}

app.post("/submit-complete-enquiry", async (req, res) => {
  console.log("Received complete enquiry submission:");
  console.log(req.body);

  try {
    if (
      !req.body.name ||
      !req.body.email ||
      !req.body.mobile ||
      !req.body.enquiry_type
    ) {
      console.error("Missing basic information in complete enquiry");
      return res.status(400).sendFile(path.join(__dirname, "error.html"));
    }

    let shootDate = null;
    let timeSlot = req.body.time_slot;

    if (req.body.shoot_date) {
      console.log("Original shoot_date:", req.body.shoot_date);
      shootDate = createUTCDate(req.body.shoot_date);
      console.log("Parsed shootDate:", shootDate);
      console.log("shootDate ISO:", shootDate.toISOString());
      console.log("shootDate local:", shootDate.toString());
    }

    if (timeSlot && !["Morning", "Afternoon", "Evening"].includes(timeSlot)) {
        return res.status(400).json({ error: "Invalid time slot provided. Must be 'Morning', 'Afternoon', or 'Evening'." });
    }

    if (shootDate) {
      const blockCheck = await isDateBlocked(shootDate);
      if (blockCheck.blocked) {
        return res.status(409).json({
          error: "Date unavailable",
          message: `The selected date is unavailable. Reason: ${
            blockCheck.reason || "Blocked by admin"
          }`,
        });
      }
    }

    if (shootDate && timeSlot) {
      const dateForQuery = new Date(shootDate);
      dateForQuery.setHours(0, 0, 0, 0);

      const dateEndForQuery = new Date(shootDate);
      dateEndForQuery.setHours(23, 59, 59, 999);

      console.log("Checking single date and time slot:", dateForQuery, timeSlot);

      const existingBooking = await Booking.findOne({
        shoot_date: { $gte: dateForQuery, $lte: dateEndForQuery },
        time_slot: timeSlot,
      });

      if (existingBooking) {
        console.error("Date and time slot already booked:", req.body.shoot_date, timeSlot);
        return res.status(409).json({
          error: "Date and time slot already booked",
          message:
            "The selected date and time slot are already booked. Please choose another date or time slot.",
        });
      }
    }

    let childDob = null;
    if (req.body.child_dob) {
      console.log("Original child_dob:", req.body.child_dob);
      childDob = createUTCDate(req.body.child_dob);
      console.log("Parsed childDob:", childDob);
    }

    const newEnquiry = new Enquiry({
      name: req.body.name,
      email: req.body.email,
      mobile: req.body.mobile,
      enquiry_type: req.body.enquiry_type,
      child_dob: childDob,
      child_weight_kg: req.body.child_weight_kg,
      gender: req.body.gender,
      address: req.body.address,
      allergies: req.body.allergies,
      preferred_package: req.body.preferred_package,
      shoot_date: shootDate,
      time_slot: timeSlot,
    });

    console.log("Enquiry to be saved:", {
      shoot_date: newEnquiry.shoot_date,
      time_slot: newEnquiry.time_slot,
    });

    const savedEnquiry = await newEnquiry.save();
    
    console.log("Saved enquiry:", {
      id: savedEnquiry._id,
      shoot_date: savedEnquiry.shoot_date,
      time_slot: savedEnquiry.time_slot,
    });
    
    console.log("Complete enquiry saved successfully:", savedEnquiry._id);

    res.sendFile(path.join(__dirname, "success.html"));
  } catch (error) {
    console.error("Error saving complete enquiry:", error.message);

    if (error.name === "ValidationError") {
      const errorMessages = Object.values(error.errors)
        .map((el) => el.message)
        .join(", ");
      console.error("Validation Errors:", errorMessages);
      res.status(400).sendFile(path.join(__dirname, "error.html"));
    } else {
      res.status(500).sendFile(path.join(__dirname, "error.html"));
    }
  }
});

app.get("/api/calendar-data", async (req, res) => {
  try {
    const bookings = await Booking.find({
      payment_status: { $ne: "Refunded" },
    });

    const enquiries = await Enquiry.find();
    const blockedDates = await BlockedDate.find();

    const calendarData = {
      bookings: bookings.map((booking) => ({
        id: booking._id,
        name: booking.name,
        email: booking.email,
        mobile: booking.mobile,
        enquiry_type: booking.enquiry_type,
        status: booking.status,
        payment_status: booking.payment_status,
        shoot_date: booking.shoot_date,
        time_slot: booking.time_slot,
        preferred_package: booking.preferred_package || "N/A",
        type: "booking",
      })),
      enquiries: enquiries.map((enquiry) => ({
        id: enquiry._id,
        name: enquiry.name,
        email: enquiry.email,
        mobile: enquiry.mobile,
        enquiry_type: enquiry.enquiry_type,
        shoot_date: enquiry.shoot_date,
        time_slot: enquiry.time_slot,
        preferred_package: enquiry.preferred_package || "N/A",
        submissionDate: enquiry.submissionDate,
        type: "enquiry",
      })),
      blockedDates: blockedDates.map((blockedDate) => ({
        id: blockedDate._id,
        start_date: blockedDate.start_date,
        end_date: blockedDate.end_date,
        reason: blockedDate.reason,
        created_at: blockedDate.created_at,
        type: "blocked",
      })),
    };

    res.json(calendarData);
  } catch (error) {
    console.error("Error fetching calendar data:", error);
    res.status(500).json({ error: "Failed to fetch calendar data" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(
    `Form page available at http://localhost:${PORT}/framesbymaheshform.html`
  );
  console.log(
    `Admin page available at http://localhost:${PORT}/adminpage.html`
  );
  console.log(
    `Package available at http://localhost:${PORT}/packages.html`
  );
});
