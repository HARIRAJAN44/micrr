import AVKit
import ExpoModulesCore
import UIKit

public class MicerRoutePickerView: ExpoView {
  let pickerView = AVRoutePickerView()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    pickerView.prioritizesVideoDevices = false
    pickerView.translatesAutoresizingMaskIntoConstraints = false
    addSubview(pickerView)

    NSLayoutConstraint.activate([
      pickerView.leadingAnchor.constraint(equalTo: leadingAnchor),
      pickerView.trailingAnchor.constraint(equalTo: trailingAnchor),
      pickerView.topAnchor.constraint(equalTo: topAnchor),
      pickerView.bottomAnchor.constraint(equalTo: bottomAnchor)
    ])
  }
}

