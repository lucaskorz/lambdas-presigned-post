import { S3Client } from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";

const s3Client = new S3Client();
const bucket = "korzteste";

export async function handler(event) {
  const { files } = JSON.parse(event.body);

  const invalidFileIndex = files.findIndex((file) => {
    return !file.fileName || !file.fileType || !file.fileSize;
  });

  if (invalidFileIndex >= 0) {
    return {
      statusCode: 400,
      body: JSON.stringify({
        error: `fileName, fileType and fileSize are required for files[${invalidFileIndex}].`,
      }),
    };
  }

  const MB_IN_BYTES = 1024 * 1024;

  const invalidFileSizeIndex = files.findIndex((file) => {
    return !file.fileSize > MB_IN_BYTES;
  });

  if (invalidFileSizeIndex >= 0) {
    return {
      statusCode: 400,
      body: JSON.stringify({
        error: `The files[${invalidFileSizeIndex}] should have up to 1MB.`,
      }),
    };
  }

  const tagging =
    "<Tagging><TagSet><Tag><Key>apply-lifecycle</Key><Value>true</Value></Tag></TagSet></Tagging>";

  const { url, fields } = await createPresignedPost(s3Client, {
    Bucket: bucket,
    Key: "user1/${filename}",
    Expires: 600,
    Conditions: [
      ["content-length-range", 0, MB_IN_BYTES],
      ["starts-with", "$Content-Type", "image/"],
      { tagging },
    ],
    Fields: { tagging },
  });

  return {
    statusCode: 200,
    body: JSON.stringify({ url, fields }),
  };
}
