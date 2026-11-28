// --- host builtins ----------------------------------------------------------------------
// Leaf modules that map onto the host platform: os, tty, url, querystring, constants and the
// streaming UTF-8 decoder.

defineBuiltin("string_decoder", {
  StringDecoder: function StringDecoder(encoding) {
    var name = String(encoding || "utf8").toLowerCase();
    var label =
      name === "utf16le" || name === "ucs2" || name === "ucs-2"
        ? "utf-16le"
        : name === "latin1" || name === "binary"
          ? "windows-1252"
          : name;
    this.encoding = name;
    try {
      this._decoder = new TextDecoder(label);
    } catch (_) {
      this._decoder = new TextDecoder("utf-8");
    }
    this.write = function (value) {
      return this._decoder.decode(asBytes(value), { stream: true });
    };
    this.end = function (value) {
      return value === undefined ? this._decoder.decode() : this._decoder.decode(asBytes(value));
    };
  },
});
// Host facts games read; values the sandbox cannot know are reported as zeros.
defineBuiltin("os", {
  platform: function () {
    return "android";
  },
  arch: function () {
    return processModule.arch;
  },
  hostname: function () {
    return "makerplay";
  },
  homedir: function () {
    return "/data";
  },
  tmpdir: function () {
    return "/data/tmp";
  },
  EOL: "\n",
  endianness: function () {
    return "LE";
  },
  availableParallelism: function () {
    return navigator.hardwareConcurrency || 2;
  },
  cpus: function () {
    var count = navigator.hardwareConcurrency || 2;
    var times = { user: 0, nice: 0, sys: 0, idle: 0, irq: 0 };
    var list = [];
    for (var index = 0; index < count; index++)
      list.push({ model: "MakerPlay CPU", speed: 0, times: times });
    return list;
  },
  totalmem: function () {
    return 0;
  },
  freemem: function () {
    return 0;
  },
  loadavg: function () {
    return [0, 0, 0];
  },
  uptime: function () {
    return performance.now() / 1000;
  },
  type: function () {
    return "Android";
  },
  release: function () {
    return navigator.userAgent;
  },
  networkInterfaces: function () {
    return {};
  },
  userInfo: function () {
    return { username: "joiplay", uid: -1, gid: -1, shell: null, homedir: "/data" };
  },
});
defineBuiltin("tty", {
  isatty: function () {
    return false;
  },
  ReadStream: function () {},
  WriteStream: function () {},
});
defineBuiltin("constants", {});
defineBuiltin("querystring", {
  stringify: function (value) {
    return new URLSearchParams(value).toString();
  },
  parse: function (value) {
    var output = {};
    new URLSearchParams(value).forEach(function (item, key) {
      output[key] = item;
    });
    return output;
  },
});
function decodeLocalFilePath(parsed) {
  if (parsed.protocol !== "file:" || parsed.hostname) {
    throw new TypeError("Expected a local file URL");
  }
  return decodeUrlPath(parsed.pathname);
}

function decodeUrlPath(pathname) {
  if (/%(?:00|2f|5c)/i.test(pathname)) {
    throw new TypeError("File URL contains an encoded path separator or null byte");
  }
  return decodeURIComponent(pathname);
}

function gameAssetUrlToPath(url) {
  var location = root.location;
  if (!location || url.protocol !== "https:" || url.origin !== location.origin) return null;
  var mount = /^\/session\/[a-z0-9-]+\/asset\//i.exec(location.pathname);
  if (!mount || !url.pathname.startsWith(mount[0])) return null;
  return "/game/" + decodeUrlPath(url.pathname.slice(mount[0].length));
}

defineBuiltin("url", {
  URL: root.URL,
  URLSearchParams: root.URLSearchParams,
  pathToFileURL: function (path) {
    var pathname = pathModule.resolve(path).split("/").map(encodeURIComponent).join("/");
    return new URL("file://" + pathname);
  },
  fileURLToPath: function (url) {
    var parsed = new URL(url);
    // Plugins use the document URL to find files beside the game entry point.
    var gamePath = gameAssetUrlToPath(parsed);
    if (gamePath !== null) return gamePath;
    if (parsed.protocol !== "file:" || parsed.hostname) return parsed.pathname;
    return decodeLocalFilePath(parsed);
  },
});
defineBuiltin("punycode", {
  ucs2: {
    decode: function (value) {
      return Array.from(String(value), function (ch) {
        return ch.codePointAt(0);
      });
    },
    encode: function (points) {
      return Array.from(points, function (point) {
        return String.fromCodePoint(point);
      }).join("");
    },
  },
  decode: function (value) {
    return String(value);
  },
  encode: function (value) {
    return String(value);
  },
  toASCII: function (value) {
    return String(value);
  },
  toUnicode: function (value) {
    return String(value);
  },
});
defineBuiltin("_process", processModule);
defineBuiltin("worker_threads", {
  isMainThread: true,
  parentPort: null,
  workerData: null,
  Worker: function () {
    throw new Error("worker_threads is not supported");
  },
});
