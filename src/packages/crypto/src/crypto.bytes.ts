import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";

export type ByteInput = Uint8Array | ArrayBuffer | readonly number[];

export function toBytes(input: ByteInput): Uint8Array {
  if (input instanceof Uint8Array) {
    return input;
  }
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }
  return new Uint8Array(input);
}

export function bytesToBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}

export function base64ToBytes(value: string): Uint8Array {
  return new Uint8Array(Buffer.from(value, "base64"));
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

export { bytesToHex, hexToBytes, utf8ToBytes };
