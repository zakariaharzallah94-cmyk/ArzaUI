#!/bin/bash
# montage.sh <images comp> <son.wav> <sortie.mp4>
ffmpeg -v error -y -framerate 24 -i "$1/%04d.jpg" -i "$2" -c:v libx264 -preset slow -crf ${4:-15} -pix_fmt yuv420p -color_range tv -vf "scale=out_range=tv:out_color_matrix=bt709" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -shortest -movflags +faststart "$3"
