import { Ionicons } from "@expo/vector-icons"
import { Image, Modal, ScrollView, Text, TouchableOpacity, View } from "react-native"
interface PackageItem {
    itemName: string;
    quantity: string;
    image: string;
}
interface Package {
    id: number;
    name: string;
    quantity: number;
    price: number;
    useOfPack?: string;
    isAddon?: boolean;
    image?: string;
    packageImage?: string;
    items: PackageItem[];
}
interface PackageModalProps {
    visible: boolean,
    onVisible: (bool: boolean) => void,
    packages: Package[]
}

export const PackageModal = ({ visible, onVisible, packages }: PackageModalProps) => {
    {/* PACKAGE DETAILS MODAL */ }
    return (<Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() =>
            onVisible(false)
        }
    >
        <View
            style={{
                flex: 1,
                backgroundColor:
                    "rgba(0,0,0,0.35)",
                justifyContent: "center",
                paddingHorizontal: 12,

            }}
        >
            <View
                style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: 9,
                    maxHeight: "72%",
                    padding: 10,
                }}
            >
                {/* Modal Header */}

                <View
                    style={{
                        flexDirection:
                            "row",
                        justifyContent:
                            "space-between",
                        alignItems:
                            "center",
                        marginBottom: 10,
                        marginTop: 5
                    }}
                >
                    <Text
                        style={{
                            fontSize: 14,
                            fontWeight:
                                "600",
                        }}
                    >
                        Packages ({packages.length})
                    </Text>

                    <TouchableOpacity
                        onPress={() =>
                            onVisible(
                                false
                            )
                        }
                        style={{
                            width: 18,
                            height: 18,
                            borderRadius: 99,
                            backgroundColor:
                                "#000",
                            justifyContent:
                                "center",
                            alignItems:
                                "center",
                        }}
                    >
                        <Ionicons
                            name="close"
                            size={9}
                            color="#FFF"
                        />
                    </TouchableOpacity>
                </View>

                {/* Selected packages list with ScrollView */}
                <ScrollView showsVerticalScrollIndicator={false}>
                    {packages && packages.map((pkg) => (
                        <View
                            key={pkg.id}
                            style={{
                                borderWidth: 1,
                                borderColor:
                                    "#DDE3E8",
                                borderRadius: 20,
                                paddingHorizontal:
                                    10,
                                paddingVertical:
                                    12,
                                marginBottom: 13
                            }}
                        >
                            <View
                                style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    marginBottom: 8,
                                }}
                            >
                                <Text
                                    style={{
                                        fontSize: 13,
                                        fontWeight: "600",
                                        flex: 1,
                                    }}
                                >
                                    {pkg.name} {pkg.quantity > 1 ? `(X${pkg.quantity})` : ""}
                                </Text>
                                {pkg.isAddon && (
                                    <Text
                                        style={{
                                            fontSize: 11.5,
                                            fontWeight: "600",
                                            color: "#F97316",
                                            marginLeft: 8,
                                        }}
                                    >
                                        Add-On
                                    </Text>
                                )}
                            </View>

                            {pkg.items && pkg.items.map(
                                (
                                    item,
                                    index
                                ) => (
                                    <View
                                        key={`${item.itemName}-${index}`}
                                        style={{
                                            flexDirection:
                                                "row",
                                            alignItems:
                                                "center",
                                            paddingVertical:
                                                10,
                                            borderTopWidth:
                                                1,
                                            borderTopColor:
                                                "#ECEFF2",
                                        }}
                                    >
                                        <Image
                                            source={{
                                                uri: item.image,
                                            }}
                                            style={{
                                                width: 30,
                                                height: 30,
                                                borderRadius: 15,
                                                marginRight: 12,
                                            }}
                                        />

                                        <View
                                            style={{
                                                flex: 1,
                                            }}
                                        >
                                            <Text
                                                style={{
                                                    fontSize: 13,
                                                    fontWeight:
                                                        "500",
                                                }}
                                            >
                                                {
                                                    item.itemName
                                                }
                                            </Text>

                                            <Text
                                                style={{
                                                    fontSize: 12,
                                                    color:
                                                        "#5A5859",
                                                    marginTop:
                                                        1,
                                                }}
                                            >
                                                {
                                                    item.quantity
                                                }
                                            </Text>
                                        </View>
                                    </View>
                                )
                            )}
                        </View>
                    ))}
                </ScrollView>
            </View>
        </View>
    </Modal>)
}