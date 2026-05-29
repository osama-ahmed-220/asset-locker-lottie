import { dirname } from 'node:path'
import ffmpeg from 'fluent-ffmpeg'

const ffmpegPath = process.env.FFMPEG_PATH
if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath)
} else {
  const { default: installer } = await import('@ffmpeg-installer/ffmpeg')
  ffmpeg.setFfmpegPath(installer.path)
}

interface EncodeArgs {
  framePattern: string
  frameRate: number
  outputPath: string
  format: 'gif' | 'mp4'
}

export const encode = ({ framePattern, frameRate, outputPath, format }: EncodeArgs) =>
  new Promise<void>((resolve, reject) => {
    const cmd = ffmpeg()
      .input(framePattern)
      .inputOptions(['-y', '-framerate', String(frameRate)])

    if (format === 'gif') {
      cmd
        .complexFilter([
          'split [a][b]',
          '[a] palettegen=stats_mode=diff [palette]',
          '[b][palette] paletteuse=dither=bayer:bayer_scale=5',
        ])
        .outputOptions(['-loop', '0'])
    } else {
      cmd
        .videoCodec('libx264')
        .outputOptions([
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          '-vf',
          'scale=trunc(iw/2)*2:trunc(ih/2)*2',
        ])
    }

    cmd
      .output(outputPath)
      .on('end', () => resolve())
      .on('error', (err) => reject(err))
      .run()
  })

export const ensureDirExists = dirname
