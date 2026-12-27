require 'xcodeproj'
project = Xcodeproj::Project.new('WalkPocket.xcodeproj')
group = project.main_group.new_group('Pocket','Pocket')
files = Dir.glob('Pocket/*.swift').sort.map{|file| group.new_file(File.basename(file))}
words = group.new_file('words.json')
entitlements = group.new_file('Pocket.entitlements')
strings = group.new_variant_group('InfoPlist.strings')
langs = Dir.glob("Pocket/*.lproj").sort.map{|p| File.basename(p,'.lproj')}
project.root_object.known_regions = langs
langs.each do |lang|
  f = strings.new_file("#{lang}.lproj/InfoPlist.strings")
  f.name = lang
end
%w[WalkPocket WalkPocketHealth].each do |name|
  health = name.end_with?('Health')
  target = project.new_target(:application, name, :ios, '17.0')
  target.add_file_references(files)
  target.resources_build_phase.add_file_reference(words)
  target.resources_build_phase.add_file_reference(strings)
  target.build_configurations.each do |config|
    settings = config.build_settings
    settings.merge!({
      "GENERATE_INFOPLIST_FILE" => "YES",
      "INFOPLIST_KEY_CFBundleDisplayName" => health ? "Amma Health" : "Amma Walk",
      "INFOPLIST_KEY_NSMotionUsageDescription" => "Read today's iPhone step count to review your walk and save your total.",
      "INFOPLIST_KEY_UILaunchScreen_Generation" => "YES",
      "INFOPLIST_KEY_UIApplicationSceneManifest_Generation" => "YES",
      "INFOPLIST_KEY_UISupportedInterfaceOrientations" => "UIInterfaceOrientationPortrait UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight",
      "PRODUCT_BUNDLE_IDENTIFIER" => "in.walkwithamma.#{name.downcase}",
      "PRODUCT_NAME" => "$(TARGET_NAME)",
      "CURRENT_PROJECT_VERSION" => "1",
      "MARKETING_VERSION" => "1.0",
      "CODE_SIGN_STYLE" => "Automatic",
      "TARGETED_DEVICE_FAMILY" => "1",
      "SWIFT_VERSION" => "5.0"
    })
    if health
      settings["CODE_SIGN_ENTITLEMENTS"] = "Pocket/Pocket.entitlements"
      settings["SWIFT_ACTIVE_COMPILATION_CONDITIONS"] = "$(inherited) HEALTH_ACCESS"
      settings["INFOPLIST_KEY_NSHealthShareUsageDescription"] = "Read only today's total step count to review your walk and optionally save your total."
    end
  end
end
project.files.select { |f| f.path.end_with?("Foundation.framework") }.each do |f|
  f.path = "System/Library/Frameworks/Foundation.framework"
  f.source_tree = "SDKROOT"
end
project.predictabilize_uuids
project.save
project.recreate_user_schemes(true)
project.targets.each do |target|
  Xcodeproj::XCScheme.share_scheme(project.path, target.name)
end
