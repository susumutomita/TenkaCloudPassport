const fs = require('node:fs');
const path = require('node:path');
const {
  IOSConfig,
  withDangerousMod,
  withInfoPlist,
  withXcodeProject,
} = require('expo/config-plugins');

const url = 'https://github.com/kitknox/rootshell-vnc.git';
const revision = 'c1ee708b713276442f88edeacf84f5c97ed68f80';
const productName = 'rootshellVNC';
const files = [
  'PassportMacAccessView.swift',
  'PassportMacEndpoint.swift',
  'PassportMacAccessBridge.swift',
  'PassportMacAccessBridge.m',
];

function addEngine(project, target) {
  const objects = project.hash.project.objects;
  objects.XCRemoteSwiftPackageReference ??= {};
  objects.XCSwiftPackageProductDependency ??= {};
  const references = objects.XCRemoteSwiftPackageReference;
  const dependencies = objects.XCSwiftPackageProductDependency;
  const projectRecord = project.getFirstProject().firstProject;
  projectRecord.packageReferences ??= [];
  target.target.packageProductDependencies ??= [];
  if (
    target.target.packageProductDependencies.some(
      ({ value }) => dependencies[value]?.productName === productName
    )
  )
    return;

  const packageId = project.generateUuid();
  const dependencyId = project.generateUuid();
  const buildId = project.generateUuid();
  references[packageId] = {
    isa: 'XCRemoteSwiftPackageReference',
    repositoryURL: JSON.stringify(url),
    requirement: { kind: 'revision', revision },
  };
  dependencies[dependencyId] = {
    isa: 'XCSwiftPackageProductDependency',
    package: packageId,
    productName,
  };
  projectRecord.packageReferences.push({
    value: packageId,
    comment: productName,
  });
  target.target.packageProductDependencies.push({
    value: dependencyId,
    comment: productName,
  });
  objects.PBXBuildFile[buildId] = {
    isa: 'PBXBuildFile',
    productRef: dependencyId,
    productRef_comment: productName,
  };
  const frameworks = target.target.buildPhases
    .map(({ value }) => objects.PBXFrameworksBuildPhase[value])
    .find(Boolean);
  if (!frameworks)
    throw new Error('Passport iOS target has no frameworks phase');
  frameworks.files.push({ value: buildId, comment: productName });
}

module.exports = function withPassportMacAccess(config) {
  // Internal development only. Ordinary, web, and App Store builds do not
  // receive the iOS permission or the native dependency.
  if (process.env.PASSPORT_MAC_ACCESS_PREVIEW !== '1') {
    return withXcodeProject(config, (result) => {
      const objects = result.modResults.hash.project.objects;
      if (
        Object.values(objects.XCSwiftPackageProductDependency ?? {}).some(
          (entry) => entry?.productName === productName
        )
      ) {
        throw new Error(
          'Run a clean iOS prebuild before switching off Mac Access preview'
        );
      }
      return result;
    });
  }

  config = withInfoPlist(config, (result) => {
    result.modResults.NSLocalNetworkUsageDescription =
      'Connect to your own Mac for Screen Sharing on trusted Wi-Fi.';
    return result;
  });
  config = withDangerousMod(config, [
    'ios',
    (result) => {
      const { projectRoot, platformProjectRoot, projectName } =
        result.modRequest;
      for (const file of files) {
        fs.copyFileSync(
          path.join(projectRoot, 'native', 'mac-access', file),
          path.join(platformProjectRoot, projectName, file)
        );
      }
      const lockDirectory = path.join(
        platformProjectRoot,
        `${projectName}.xcodeproj`,
        'project.xcworkspace',
        'xcshareddata',
        'swiftpm'
      );
      fs.mkdirSync(lockDirectory, { recursive: true });
      fs.copyFileSync(
        path.join(projectRoot, 'native', 'mac-access', 'Package.resolved'),
        path.join(lockDirectory, 'Package.resolved')
      );
      return result;
    },
  ]);
  return withXcodeProject(config, (result) => {
    const project = result.modResults;
    const projectName = result.modRequest.projectName;
    const target = IOSConfig.XcodeUtils.getApplicationNativeTarget({
      project,
      projectName,
    });
    for (const file of files) {
      IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
        project,
        groupName: projectName,
        filepath: path.posix.join(projectName, file),
        targetUuid: target.uuid,
      });
    }
    const objects = project.hash.project.objects;
    const configList =
      objects.XCConfigurationList[target.target.buildConfigurationList];
    for (const { value } of configList.buildConfigurations) {
      objects.XCBuildConfiguration[
        value
      ].buildSettings.IPHONEOS_DEPLOYMENT_TARGET = '18.0';
    }
    addEngine(project, target);
    return result;
  });
};
