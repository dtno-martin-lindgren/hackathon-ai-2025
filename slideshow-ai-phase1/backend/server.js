require("dotenv").config();
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");
const ffmpeg = require("fluent-ffmpeg");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const PORT = 3001;

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.use(cors());
app.use(express.json());

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    if (extname) {
      cb(null, true);
    } else {
      cb(new Error("Only image files allowed"));
    }
  },
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/generate-slideshow-from-urls", express.json(), async (req, res) => {
  try {
    const { imageUrls } = req.body;

    if (!imageUrls || !Array.isArray(imageUrls) || imageUrls.length === 0) {
      return res.status(400).json({ error: "Provide an array of imageUrls" });
    }

    console.log(`Processing ${imageUrls.length} image URLs`);

    const uploadDir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const imagePaths = [];
    const fetch = (await import('node-fetch')).default;

    for (let i = 0; i < imageUrls.length; i++) {
      const url = imageUrls[i];
      console.log(`Downloading image ${i + 1}/${imageUrls.length}`);
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to download image from ${url}`);
      }

      const buffer = await response.buffer();
      const imagePath = path.join(uploadDir, `url-${Date.now()}-${i}.jpg`);
      fs.writeFileSync(imagePath, buffer);
      imagePaths.push(imagePath);
    }

    const outputDir = path.join(__dirname, "../output");
    const outputPath = path.join(outputDir, `slideshow-${Date.now()}.mp4`);

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    await createSimpleSlideshow(imagePaths, outputPath);

    res.sendFile(outputPath, (err) => {
      if (err) {
        console.error("Error:", err);
        res.status(500).json({ error: "Failed to send video" });
      }
      setTimeout(() => {
        imagePaths.forEach((p) => fs.existsSync(p) && fs.unlinkSync(p));
      }, 5000);
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ error: error.message });
  }
});

app.post(
  "/api/generate-slideshow",
  upload.array("images", 10),
  async (req, res) => {
    try {
      if (!req.files || req.files.length < 2) {
        return res.status(400).json({ error: "Upload at least 2 images" });
      }

      console.log(`Processing ${req.files.length} images`);

      const imagePaths = req.files.map((f) => f.path);
      const outputDir = path.join(__dirname, "../output");
      const outputPath = path.join(outputDir, `slideshow-${Date.now()}.mp4`);

      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      await createSimpleSlideshow(imagePaths, outputPath);

      res.sendFile(outputPath, (err) => {
        if (err) {
          console.error("Error:", err);
          res.status(500).json({ error: "Failed to send video" });
        }
        setTimeout(
          () => imagePaths.forEach((p) => fs.existsSync(p) && fs.unlinkSync(p)),
          5000
        );
      });
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({ error: error.message });
    }
  }
);

function createSimpleSlideshow(imagePaths, outputPath) {
  return new Promise(async (resolve, reject) => {
    try {
      const tempVideos = [];
      const outputDir = path.dirname(outputPath);

      for (let i = 0; i < imagePaths.length; i++) {
        const tempVideo = path.join(
          outputDir,
          `temp-clip-${Date.now()}-${i}.mp4`
        );
        const analysis = await analyzeImageWithGemini(imagePaths[i]);
        await createZoomPanClip(imagePaths[i], tempVideo, i, analysis);
        tempVideos.push(tempVideo);
      }

      const concatList = path.join(__dirname, `concat-${Date.now()}.txt`);
      fs.writeFileSync(
        concatList,
        tempVideos.map((v) => `file '${v.replace(/\\/g, "/")}'`).join("\n")
      );

      ffmpeg()
        .input(concatList)
        .inputOptions(["-f concat", "-safe 0"])
        .outputOptions(["-c copy"])
        .output(outputPath)
        .on("end", () => {
          fs.unlinkSync(concatList);
          tempVideos.forEach((v) => fs.existsSync(v) && fs.unlinkSync(v));
          resolve();
        })
        .on("error", (err) => {
          fs.existsSync(concatList) && fs.unlinkSync(concatList);
          tempVideos.forEach((v) => fs.existsSync(v) && fs.unlinkSync(v));
          reject(err);
        })
        .run();
    } catch (err) {
      reject(err);
    }
  });
}

async function analyzeImageWithGemini(imagePath) {
  const maxRetries = 2;
  const retryDelay = 3000;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      if (attempt > 0) {
        console.log(`Retry attempt ${attempt + 1}/${maxRetries} after delay...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      }
      
      const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

      const imageData = fs.readFileSync(imagePath);
      const base64Image = imageData.toString("base64");
      
      // Detect MIME type based on file extension or magic bytes
      let mimeType = "image/jpeg";
      if (imagePath.toLowerCase().endsWith('.png')) {
        mimeType = "image/png";
      } else if (imagePath.toLowerCase().endsWith('.webp')) {
        mimeType = "image/webp";
      }

      const prompt = `Analyze this hotel/travel image and choose the MOST CINEMATIC camera movement.

Available movements:
- zoom-in: Dramatic zoom into subject
- zoom-out: Pull back reveal
- pan-left: Sweep left across scene
- pan-right: Sweep right across scene  
- pan-up: Tilt up (great for tall buildings)
- pan-down: Tilt down (great for aerial/landscape)
- diagonal-down-right: Dynamic diagonal movement
- diagonal-up-left: Dynamic diagonal movement
- zoom-rotate: Zoom with subtle circular motion
- slow-drift: Gentle floating effect

Choose based on image content. Be creative and VARY your choices!

Respond ONLY with valid JSON (no markdown):
{
  "focalPoint": "description of main subject",
  "movement": "one of the movements above",
  "reasoning": "why this movement fits"
}`;

      const result = await model.generateContent([
        { inlineData: { mimeType: mimeType, data: base64Image } },
        prompt,
      ]);

      const response = await result.response;
      const text = response.text();

      console.log("Gemini response:", text);

      // Remove markdown code blocks if present
      const cleanText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const analysis = JSON.parse(jsonMatch[0]);
        console.log("✅ Gemini analysis:", analysis);
        return analysis;
      }

      console.log("⚠️ No JSON found in response, using default");
      return { movement: null, focalPoint: "center", reasoning: "no-json-response" };
    } catch (error) {
      console.error(`❌ Gemini analysis error (attempt ${attempt + 1}):`, error.message);
      
      if (error.message.includes('503') || error.message.includes('overloaded') || error.message.includes('429')) {
        if (attempt < maxRetries - 1) {
          console.log('Retrying due to API overload...');
          continue;
        }
      }
      
      if (error.message.includes('400') || error.message.includes('Unable to process')) {
        console.log('⚠️ Image processing error, falling back to rotation');
        return { movement: null, focalPoint: "center", reasoning: "image-error" };
      }
      
      return { movement: null, focalPoint: "center", reasoning: "fallback" };
    }
  }
  
  return { movement: null, focalPoint: "center", reasoning: "max-retries" };
}

function createZoomPanClip(imagePath, outputPath, index, analysis = null) {
  return new Promise((resolve, reject) => {
    const duration = 2;
    const fps = 30;
    const totalFrames = duration * fps;

    const effects = {
      "zoom-in": `zoompan=z='min(zoom+0.0015,1.5)':d=${totalFrames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1920x1080:fps=${fps}`,
      "zoom-out": `zoompan=z='if(lte(zoom,1.0),1.5,max(1.001,zoom-0.0015))':d=${totalFrames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1920x1080:fps=${fps}`,
      "pan-right": `zoompan=z='min(zoom+0.0015,1.5)':d=${totalFrames}:x='if(gte(zoom,1.5),x,x+1)':y='ih/2-(ih/zoom/2)':s=1920x1080:fps=${fps}`,
      "pan-left": `zoompan=z='min(zoom+0.0015,1.5)':d=${totalFrames}:x='if(gte(zoom,1.5),x,x-1)':y='ih/2-(ih/zoom/2)':s=1920x1080:fps=${fps}`,
      "pan-up": `zoompan=z='min(zoom+0.0015,1.5)':d=${totalFrames}:x='iw/2-(iw/zoom/2)':y='if(gte(zoom,1.5),y,y-1)':s=1920x1080:fps=${fps}`,
      "pan-down": `zoompan=z='min(zoom+0.0015,1.5)':d=${totalFrames}:x='iw/2-(iw/zoom/2)':y='if(gte(zoom,1.5),y,y+1)':s=1920x1080:fps=${fps}`,
      "diagonal-down-right": `zoompan=z='min(zoom+0.0015,1.5)':d=${totalFrames}:x='if(gte(zoom,1.5),x,x+1)':y='if(gte(zoom,1.5),y,y+1)':s=1920x1080:fps=${fps}`,
      "diagonal-up-left": `zoompan=z='min(zoom+0.0015,1.5)':d=${totalFrames}:x='if(gte(zoom,1.5),x,x-1)':y='if(gte(zoom,1.5),y,y-1)':s=1920x1080:fps=${fps}`,
      "zoom-rotate": `zoompan=z='min(zoom+0.0015,1.5)':d=${totalFrames}:x='iw/2-(iw/zoom/2)+sin(on/${fps})*20':y='ih/2-(ih/zoom/2)+cos(on/${fps})*20':s=1920x1080:fps=${fps}`,
      "slow-drift": `zoompan=z='1.2':d=${totalFrames}:x='iw/2-(iw/zoom/2)+sin(on/${fps})*10':y='ih/2-(ih/zoom/2)':s=1920x1080:fps=${fps}`
    };

    let effect;
    if (analysis && analysis.movement && effects[analysis.movement]) {
      effect = effects[analysis.movement];
      console.log(`Using AI-selected effect: ${analysis.movement}`);
    } else {
      const fallbackEffects = Object.values(effects);
      effect = fallbackEffects[index % fallbackEffects.length];
      console.log(`Using fallback effect for image ${index}: ${Object.keys(effects)[index % fallbackEffects.length]}`);
    }

    ffmpeg()
      .input(imagePath)
      .loop(duration)
      .outputOptions([
        `-vf ${effect}`,
        "-c:v libx264",
        "-t",
        duration.toString(),
        "-pix_fmt yuv420p",
      ])
      .output(outputPath)
      .on("end", resolve)
      .on("error", reject)
      .run();
  });
}

app.listen(PORT, () => console.log(`🚀 Server on http://localhost:${PORT}`));
