const productVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/u;
const maximumMajor = '18446744073709551615';

export function verifyReleaseVersion(value) {
  const parts = typeof value === 'string' ? productVersion.exec(value) : null;
  if (!parts) throw new Error('发布版本须使用 x.y.z');
  const [, major, minor, patch] = parts;
  if (major.length > maximumMajor.length || (major.length === maximumMajor.length && major > maximumMajor)) {
    throw new Error('semantic version major must be within 0..' + maximumMajor);
  }
  if (minor.length > 2 || patch.length > 2) {
    throw new Error('semantic version minor and patch components must be within 0..99');
  }
  return value;
}

export function summarizeProjectVersions(sources) {
  if (!sources.length) throw new Error('需要至少一个项目版本来源');
  for (const { capability, version } of sources) {
    if (typeof version !== 'string' || !version.trim()) throw new Error(capability + ' 没有返回有效的项目版本');
  }
  const { version } = sources[0];
  if (sources.some(source => source.version !== version)) {
    throw new Error('组合项目的发布版本须一致：' + sources.map(item => item.capability + '=' + item.version).join('、'));
  }
  return { version, sources };
}
