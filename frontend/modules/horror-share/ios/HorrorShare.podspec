Pod::Spec.new do |s|
  s.name           = 'HorrorShare'
  s.version        = '1.0.0'
  s.summary        = 'Native image + text share sheet for Dark Camera horror cards'
  s.description    = 'Presents UIActivityViewController with both a local image file and accompanying text.'
  s.homepage       = 'https://example.com'
  s.license        = 'MIT'
  s.author         = 'camera-app'
  s.source         = { git: '' }
  s.platform       = :ios, '15.1'
  s.swift_version  = '5.9'
  s.dependency 'ExpoModulesCore'
  s.source_files   = 'ios/**/*.swift'
end
