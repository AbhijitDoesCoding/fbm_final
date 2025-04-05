const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const multer = require("multer");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;

// MongoDB Connection
const mongoURI =
  "mongodb+srv://fbmuser:fbmuser@cluster0.ml0ghqj.mongodb.net/framesByMaheshDB?retryWrites=true&w=majority&appName=Cluster0";

mongoose
  .connect(mongoURI, {})
  .then(() => console.log("MongoDB Connected successfully!"))
  .catch((err) => console.error("MongoDB Connection Error:", err));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "images/uploads");
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Create unique filename with original extension
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, "portfolio-" + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    // Accept only image files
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
  submissionDate: { type: Date, default: Date.now },
});

const imageSchema = new mongoose.Schema({
  path: { type: String, required: true },
  alt: { type: String, default: "Portfolio Image" },
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  uploadDate: { type: Date, default: Date.now },
});

// Booking schema - similar to enquiry but with additional fields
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
  status: { type: String, default: "Confirmed" },
  payment_status: { type: String, default: "Pending" },
  notes: { type: String },
  original_enquiry_id: { type: mongoose.Schema.Types.ObjectId, ref: "Enquiry" },
  created_at: { type: Date, default: Date.now },
});

// Models
const Enquiry = mongoose.model("Enquiry", enquirySchema);
const Image = mongoose.model("Image", imageSchema);
const Booking = mongoose.model("Booking", bookingSchema);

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

// API Endpoints
// Get all enquiries
app.get("/api/enquiries", async (req, res) => {
  try {
    const enquiries = await Enquiry.find().sort({ submissionDate: -1 });
    res.json(enquiries);
  } catch (error) {
    console.error("Error fetching enquiries:", error);
    res.status(500).json({ error: "Failed to fetch enquiries" });
  }
});

// Get all bookings
app.get("/api/bookings", async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ created_at: -1 });
    res.json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

// Get booked dates - prioritize bookings table
app.get("/api/booked-dates", async (req, res) => {
  try {
    // First get all dates from bookings table
    const bookings = await Booking.find(
      {
        shoot_date: { $exists: true },
        $expr: { $ne: ["$shoot_date", null] },
      },
      "shoot_date"
    );

    // Format booking dates
    const bookedDates = bookings.map((booking) => {
      const date = new Date(booking.shoot_date);
      return date.toISOString().split("T")[0]; // Format as YYYY-MM-DD
    });

    // Remove duplicates
    const uniqueBookedDates = [...new Set(bookedDates)];

    res.json(uniqueBookedDates);
  } catch (error) {
    console.error("Error fetching booked dates:", error);
    res.status(500).json({ error: "Failed to fetch booked dates" });
  }
});

// Get all images
app.get("/api/images", async (req, res) => {
  try {
    const images = await Image.find({ active: true }).sort({ order: 1 });
    res.json(images);
  } catch (error) {
    console.error("Error fetching images:", error);
    res.status(500).json({ error: "Failed to fetch images" });
  }
});

// Upload image
app.post("/api/upload-image", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Create relative path for database storage
    const relativePath = "/images/uploads/" + req.file.filename;

    // Create new image document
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

// Delete image
app.delete("/api/images/:id", async (req, res) => {
  try {
    const image = await Image.findById(req.params.id);

    if (!image) {
      return res.status(404).json({ error: "Image not found" });
    }

    // Delete the image file from the filesystem
    const imagePath = path.join(__dirname, image.path);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    // Delete the image document from the database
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

// Convert enquiry to booking and delete the enquiry
app.post("/api/convert-to-booking/:id", async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({ error: "Enquiry not found" });
    }

    // Create new booking from enquiry data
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
      original_enquiry_id: enquiry._id,
    });

    // Save the new booking
    const savedBooking = await newBooking.save();

    // Delete the original enquiry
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

// Update enquiry
app.put("/api/enquiries/:id", async (req, res) => {
  try {
    const enquiryId = req.params.id;
    const updateData = req.body;

    // Convert date strings to Date objects
    if (updateData.child_dob)
      updateData.child_dob = new Date(updateData.child_dob);
    if (updateData.shoot_date)
      updateData.shoot_date = new Date(updateData.shoot_date);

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

// Update booking
app.put("/api/bookings/:id", async (req, res) => {
  try {
    const bookingId = req.params.id;
    const updateData = req.body;

    // Convert date strings to Date objects
    if (updateData.child_dob)
      updateData.child_dob = new Date(updateData.child_dob);
    if (updateData.shoot_date)
      updateData.shoot_date = new Date(updateData.shoot_date);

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

// Delete booking
app.delete("/api/bookings/:id", async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    // Delete the booking
    await Booking.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Booking deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting booking:", error);
    res.status(500).json({ error: "Failed to delete booking" });
  }
});

// Submit first form (basic enquiry)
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

// Submit complete enquiry (second form)
app.post("/submit-complete-enquiry", async (req, res) => {
  console.log("Received complete enquiry submission:");
  console.log(req.body);

  try {
    // Check if basic info is provided
    if (
      !req.body.name ||
      !req.body.email ||
      !req.body.mobile ||
      !req.body.enquiry_type
    ) {
      console.error("Missing basic information in complete enquiry");
      return res.status(400).sendFile(path.join(__dirname, "error.html"));
    }

    // Double-check if the selected date is already booked
    // This is a safety check in case the client-side validation is bypassed
    if (req.body.shoot_date) {
      const selectedDate = new Date(req.body.shoot_date);
      selectedDate.setHours(0, 0, 0, 0);

      // Format date for query
      const dateStart = new Date(selectedDate);
      const dateEnd = new Date(selectedDate);
      dateEnd.setHours(23, 59, 59, 999);

      // Check bookings only
      const existingBooking = await Booking.findOne({
        shoot_date: { $gte: dateStart, $lte: dateEnd },
      });

      if (existingBooking) {
        console.error("Date already booked:", req.body.shoot_date);
        // Instead of redirecting to error page, send a JSON response
        return res.status(409).json({
          error: "Date already booked",
          message:
            "The selected date is already booked. Please choose another date.",
        });
      }
    }

    const newEnquiry = new Enquiry({
      name: req.body.name,
      email: req.body.email,
      mobile: req.body.mobile,
      enquiry_type: req.body.enquiry_type,
      child_dob: req.body.child_dob,
      child_weight_kg: req.body.child_weight_kg,
      gender: req.body.gender,
      address: req.body.address,
      allergies: req.body.allergies,
      preferred_package: req.body.preferred_package,
      shoot_date: req.body.shoot_date,
    });

    const savedEnquiry = await newEnquiry.save();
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

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(
    `Form page available at http://localhost:${PORT}/framesbymaheshform.html`
  );
  console.log(
    `Admin page available at http://localhost:${PORT}/adminpage.html`
  );
});
