import { describe, expect, it } from 'vitest';
import { smartHost } from '../../src/core/smart-domain.js';

describe('smartHost', () => {
  it.each([
    ['34.12.55.7.bc.googleusercontent.com', 'googlecloud'],
    ['ec2-54-12-3-4.compute-1.amazonaws.com', 'aws-ec2'],
    ['ec2-54-12-3-4.eu-west-1.compute.amazonaws.com', 'aws-ec2'],
    ['d111111abcdef8.cloudfront.net', 'cloudfront'],
  ])('shortens %s', (host, display) => {
    expect(smartHost(host)).toEqual({ raw: host, display });
  });

  it('is case-insensitive and tolerates a trailing dot', () => {
    expect(smartHost('X.CloudFront.NET.').display).toBe('cloudfront');
  });

  it('keeps the raw host when disabled', () => {
    const host = 'd1.cloudfront.net';
    expect(smartHost(host, false)).toEqual({ raw: host, display: host });
  });

  it('leaves ordinary hosts and IPs alone', () => {
    expect(smartHost('github.com').display).toBe('github.com');
    expect(smartHost('140.82.121.4').display).toBe('140.82.121.4');
  });

  it('does not match lookalike suffixes', () => {
    expect(smartHost('cloudfront.net.evil.com').display).toBe('cloudfront.net.evil.com');
    expect(smartHost('ec2-1.example.com').display).toBe('ec2-1.example.com');
  });
});
