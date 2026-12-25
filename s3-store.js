'use strict';

const crypto = require('node:crypto');
const http = require('node:http');
const https = require('node:https');

/**
 * Minimal zero-dependency S3 / Cloudflare R2 client using AWS Signature V4.
 * Activated automatically when S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID,
 * and S3_SECRET_ACCESS_KEY environment variables are configured.
 */
function createS3Store(config) {
  const endpoint = config.endpoint.replace(/\/+$/, '');
  const endpointUrl = new URL(endpoint);
  const bucket = config.bucket;
  const region = config.region || 'auto';
  const accessKeyId = config.accessKeyId;
  const secretAccessKey = config.secretAccessKey;
  const prefix = (config.prefix || '').replace(/^\/+|\/+$/g, '');

  const protocolMod = endpointUrl.protocol === 'http:' ? http : https;
  const EMPTY_HASH = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

  function fullKey(key) {
    const clean = String(key || '').replace(/^\/+/, '');
    return prefix ? `${prefix}/${clean}` : clean;
  }

  function encodeS3Path(str) {
    return str
      .split('/')
      .map((seg) => encodeURIComponent(seg).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`))
      .join('/');
  }

  function hmac(key, data) {
    return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
  }

  function sha256Hex(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  function signHeaders({ method, key, query = '', payloadHash = 'UNSIGNED-PAYLOAD', extraHeaders = {} }) {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const objectPath = `/${encodeS3Path(bucket)}/${encodeS3Path(fullKey(key))}`;

    const headers = {
      host: endpointUrl.host,
      'x-amz-date': amzDate,
      'x-amz-content-sha256': payloadHash,
    };
    for (const [k, v] of Object.entries(extraHeaders)) {
      if (v !== undefined && v !== null) {
        headers[k.toLowerCase()] = String(v).trim();
      }
    }

    const sortedKeys = Object.keys(headers).sort();
    const canonicalHeaders = sortedKeys.map((k) => `${k}:${headers[k]}\n`).join('');
    const signedHeaders = sortedKeys.join(';');

    const canonicalQuery = query
      ? query
          .split('&')
          .filter(Boolean)
          .sort()
          .join('&')
      : '';

    const canonicalRequest = [method, objectPath, canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join('\n');
    const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, sha256Hex(canonicalRequest)].join('\n');

    const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp);
    const kRegion = hmac(kDate, region);
    const kService = hmac(kRegion, 's3');
    const kSigning = hmac(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

    headers.authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    return {
      urlPath: objectPath + (canonicalQuery ? `?${canonicalQuery}` : ''),
      headers,
    };
  }

  function request({ method, key, extraHeaders = {}, payloadHash = EMPTY_HASH }) {
    return new Promise((resolve, reject) => {
      const signed = signHeaders({ method, key, payloadHash, extraHeaders });
      const req = protocolMod.request(
        {
          protocol: endpointUrl.protocol,
          hostname: endpointUrl.hostname,
          port: endpointUrl.port || (endpointUrl.protocol === 'http:' ? 80 : 443),
          path: signed.urlPath,
          method,
          headers: signed.headers,
        },
        (res) => resolve(res)
      );
      req.on('error', reject);
      req.end();
    });
  }

  async function readResponseBody(res) {
    const chunks = [];
    for await (const chunk of res) chunks.push(chunk);
    return Buffer.concat(chunks);
  }

  return {
    type: 's3',
    bucket,
    endpoint,

    async getText(key) {
      const res = await request({ method: 'GET', key });
      if (res.statusCode === 404) {
        res.resume();
        return null;
      }
      if (res.statusCode >= 300) {
        const body = await readResponseBody(res);
        throw new Error(`S3 GET ${key} failed (${res.statusCode}): ${body.toString('utf8').slice(0, 200)}`);
      }
      const body = await readResponseBody(res);
      return body.toString('utf8');
    },

    async putBuffer(key, buffer, contentType = 'application/octet-stream') {
      const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
      const payloadHash = sha256Hex(buf);
      const signed = signHeaders({
        method: 'PUT',
        key,
        payloadHash,
        extraHeaders: {
          'content-type': contentType,
          'content-length': buf.length,
        },
      });
      await new Promise((resolve, reject) => {
        const req = protocolMod.request(
          {
            protocol: endpointUrl.protocol,
            hostname: endpointUrl.hostname,
            port: endpointUrl.port || (endpointUrl.protocol === 'http:' ? 80 : 443),
            path: signed.urlPath,
            method: 'PUT',
            headers: signed.headers,
          },
          async (res) => {
            const body = await readResponseBody(res);
            if (res.statusCode >= 300) {
              reject(new Error(`S3 PUT ${key} failed (${res.statusCode}): ${body.toString('utf8').slice(0, 200)}`));
              return;
            }
            resolve();
          }
        );
        req.on('error', reject);
        req.end(buf);
      });
    },

    async putFileStream(key, readable, contentLength, contentType = 'application/octet-stream') {
      const extraHeaders = {
        'content-type': contentType,
      };
      if (Number.isFinite(contentLength) && contentLength > 0) {
        extraHeaders['content-length'] = contentLength;
      }
      const signed = signHeaders({
        method: 'PUT',
        key,
        payloadHash: 'UNSIGNED-PAYLOAD',
        extraHeaders,
      });
      await new Promise((resolve, reject) => {
        const req = protocolMod.request(
          {
            protocol: endpointUrl.protocol,
            hostname: endpointUrl.hostname,
            port: endpointUrl.port || (endpointUrl.protocol === 'http:' ? 80 : 443),
            path: signed.urlPath,
            method: 'PUT',
            headers: signed.headers,
          },
          async (res) => {
            const body = await readResponseBody(res);
            if (res.statusCode >= 300) {
              reject(new Error(`S3 PUT ${key} failed (${res.statusCode}): ${body.toString('utf8').slice(0, 200)}`));
              return;
            }
            resolve();
          }
        );
        req.on('error', reject);
        readable.on('error', (err) => {
          req.destroy(err);
          reject(err);
        });
        readable.pipe(req);
      });
    },

    async getStream(key, rangeHeader = null) {
      const extraHeaders = {};
      if (rangeHeader) extraHeaders.range = rangeHeader;
      const res = await request({ method: 'GET', key, extraHeaders });
      return res;
    },

    async headObject(key) {
      const res = await request({ method: 'HEAD', key });
      res.resume();
      return res;
    },

    async deleteObject(key) {
      const res = await request({ method: 'DELETE', key });
      res.resume();
      if (res.statusCode >= 300 && res.statusCode !== 404) {
        throw new Error(`S3 DELETE ${key} failed (${res.statusCode})`);
      }
    },
  };
}

function createS3StoreFromEnv() {
  const endpoint = process.env.S3_ENDPOINT || process.env.R2_ENDPOINT || '';
  const bucket = process.env.S3_BUCKET || process.env.R2_BUCKET || '';
  const accessKeyId = process.env.S3_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID || '';
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY || '';
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }
  return createS3Store({
    endpoint,
    bucket,
    region: process.env.S3_REGION || process.env.R2_REGION || 'auto',
    accessKeyId,
    secretAccessKey,
    prefix: process.env.S3_PREFIX || 'shelf',
  });
}

module.exports = { createS3Store, createS3StoreFromEnv };
