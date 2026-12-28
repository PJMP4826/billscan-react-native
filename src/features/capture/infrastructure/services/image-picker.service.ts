import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";
import { PermissionDeniedError } from "@/src/shared/errors/PermissionDeniedError";
import { CaptureWebSource } from "@/src/features/capture/domain/enums/capture-web-source.enum";
import { ImageCapturePort } from "@/src/features/capture/domain/ports/image-capture.port";
import { CapturedImage } from "@/src/features/capture/domain/value_objects/captured-image.value_object";
import { compressImageFile } from "@/src/features/capture/infrastructure/services/web-image-compressor";

const DEFAULT_MIME_TYPE = "image/jpeg";
const DEFAULT_FILE_NAME = "image.jpg";

export class ImagePickerService implements ImageCapturePort {
  private readonly source: CaptureWebSource;

  constructor(source: CaptureWebSource = CaptureWebSource.LIBRARY) {
    this.source = source;
  }

  async capture(): Promise<CapturedImage[]> {
    const permissionResult =
      this.source === CaptureWebSource.CAMERA
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      throw new PermissionDeniedError(
        this.source === CaptureWebSource.CAMERA
          ? "Se requiere permiso para usar la cámara."
          : "Se requiere permiso para acceder al almacenamiento.",
      );
    }

    const result =
      this.source === CaptureWebSource.CAMERA
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            quality: 0.8,
            allowsMultipleSelection: false,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.8,
            allowsMultipleSelection: true,
          });

    if (result.canceled) return [];

    return Promise.all(
      result.assets.map((asset) => this.toCapturedImage(asset)),
    );
  }

  private async toCapturedImage(
    asset: ImagePicker.ImagePickerAsset,
  ): Promise<CapturedImage> {
    const fallbackImage: CapturedImage = {
      uri: asset.uri,
      width: asset.width,
      height: asset.height,
      mimeType: asset.mimeType ?? DEFAULT_MIME_TYPE,
      fileName: asset.fileName ?? DEFAULT_FILE_NAME,
      fileSize: asset.fileSize,
      base64: asset.base64 ?? undefined,
      exif: asset.exif ?? undefined,
    };

    if (Platform.OS !== "web" || !asset.file) {
      return fallbackImage;
    }

    const compressed = await compressImageFile(asset.file);
    if (!compressed) {
      return fallbackImage;
    }

    if (asset.uri?.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(asset.uri);
      } catch {
        // La URL pudo haber sido revocada previamente.
      }
    }

    return {
      uri: URL.createObjectURL(compressed.blob),
      width: compressed.width,
      height: compressed.height,
      mimeType: compressed.mimeType,
      fileName: compressed.fileName,
      fileSize: compressed.blob.size,
      blob: compressed.blob,
    };
  }
}
