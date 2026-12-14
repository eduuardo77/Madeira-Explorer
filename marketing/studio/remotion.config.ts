// Remotion settings for Bruma's studio. Footage and sound are served from ../media (the catalogue
// made by tools/media/ingest.py), so staticFile('clips/x.mp4') is marketing/media/clips/x.mp4.
import {Config} from '@remotion/cli/config';

Config.setPublicDir('../media');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setCodec('h264');
Config.setCrf(16);
Config.setPixelFormat('yuv420p');
Config.setConcurrency(6);
