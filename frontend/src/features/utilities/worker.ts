import { calculate } from "./calculate";
self.onmessage = async ({ data: { tool, fields, file } }) => {
  try {
    self.postMessage({
      text: calculate(tool, fields, await file?.arrayBuffer()),
    });
  } catch {
    self.postMessage({ error: "入力形式・範囲を確認してください。" });
  }
};
