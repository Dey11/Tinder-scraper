import Replicate from "replicate";

const CLIP_MODEL =
  "andreasjansson/clip-features:75b33f253f7714a281ad3e9b28f63e3232d583716ef6718f2e46641077ea040a";

export async function getEmbedding(
  imageUrl: string,
  replicateApiToken: string,
): Promise<number[]> {
  const replicate = new Replicate({ auth: replicateApiToken });
  const output = (await replicate.run(CLIP_MODEL, {
    input: { inputs: imageUrl },
  })) as Array<{ embedding: number[] }>;

  const embedding = output[0]?.embedding;
  if (!embedding)
    throw new Error("Replicate did not return an image embedding");
  return embedding;
}
